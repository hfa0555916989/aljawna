'use server';

import { redirect } from 'next/navigation';
import { currentUser } from './auth/session';
import { isValidBankReference, normalizeAmount, normalizeBankReference, type FieldErrors } from './auth/validation';
import { NOW_RIYADH, transaction } from './db';
import { prepareReceipt } from './receipts';

export type TransferFormState = { errors: FieldErrors; values?: Record<string, string> };

const dailyLimit = () => Math.max(0, Number(process.env.TRANSFERS_DAILY_LIMIT ?? 10) || 10);
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date());

const MSG = {
  beneficiary: 'اختر مبادرة متاحة؛ هذه المبادرة لا تستقبل حوالات حاليًا.',
  amount: 'اكتب مبلغًا أكبر من صفر، بخانتين عشريتين على الأكثر.',
  date: 'اختر تاريخ الحوالة.',
  future: 'تاريخ الحوالة لا يمكن أن يكون بعد اليوم.',
  reference: 'رقم العملية يتكون من حروف لاتينية وأرقام وشرطات فقط.',
  limit: `بلغت الحد اليومي لرفع الحوالات (${dailyLimit()}). يمكنك الرفع مجددًا غدًا.`,
};

export async function createTransferAction(_: TransferFormState, data: FormData): Promise<TransferFormState> {
  const user = await currentUser();

  if (!user) redirect('/login');
  if (user.role !== 'user') return { errors: { form: 'غير مصرّح.' } };

  const values = {
    beneficiary_id: String(data.get('beneficiary_id') ?? ''),
    amount: String(data.get('amount') ?? ''),
    transferred_on: String(data.get('transferred_on') ?? ''),
    bank_reference: String(data.get('bank_reference') ?? ''),
  };
  const errors: FieldErrors = {};

  const beneficiaryId = /^[1-9]\d{0,17}$/.test(values.beneficiary_id) ? values.beneficiary_id : null;
  if (!beneficiaryId) errors.beneficiary_id = MSG.beneficiary;

  const amount = normalizeAmount(values.amount);
  if (!amount) errors.amount = MSG.amount;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.transferred_on) || Number.isNaN(Date.parse(values.transferred_on))) errors.transferred_on = MSG.date;
  else if (values.transferred_on > today()) errors.transferred_on = MSG.future;

  if (!isValidBankReference(values.bank_reference) || values.bank_reference.length > 100) errors.bank_reference = MSG.reference;

  const file = data.get('receipt');
  const prepared = await prepareReceipt(file instanceof File ? file : null);
  if (typeof prepared === 'string') errors.receipt = prepared;

  if (Object.keys(errors).length > 0 || typeof prepared === 'string' || !beneficiaryId || !amount) {
    return { errors, values };
  }

  const reference = normalizeBankReference(values.bank_reference);

  try {
    await transaction(async (tx) => {
      // قفل صف المستخدم يسلسل الرفع المتزامن فلا يُتجاوز الحد اليومي بطلبين معًا (كما في CreateTransfer).
      await tx.query('select id from users where id = $1 for update', [user.id]);

      const [{ n }] = await tx.query<{ n: string }>(
        `select count(*) as n from transfers where user_id = $1 and created_at >= date_trunc('day', ${NOW_RIYADH})`,
        [user.id],
      );
      if (Number(n) >= dailyLimit()) throw new FormError({ form: MSG.limit });

      const [beneficiary] = await tx.query(
        `select id from beneficiaries where id = $1 and approved_at is not null and status = 'active' for share`,
        [beneficiaryId],
      );
      if (!beneficiary) throw new FormError({ beneficiary_id: MSG.beneficiary });

      const [{ repeated }] = await tx.query<{ repeated: boolean }>(
        `select exists(
           select 1 from transfers
           where receipt_hash = $4
              or ($5::text is not null and bank_reference = $5)
              or (user_id = $1 and beneficiary_id = $2 and amount = $3 and transferred_on = $6)
         ) as repeated`,
        [user.id, beneficiaryId, amount, prepared.hash, reference, values.transferred_on],
      );

      await tx.query('insert into receipt_files (path, content_type, content) values ($1, $2, $3)', [
        prepared.path,
        prepared.contentType,
        prepared.content,
      ]);

      await tx.query(
        `insert into transfers (user_id, beneficiary_id, amount, transferred_on, receipt_path, receipt_hash, bank_reference, is_repeated, review_state, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, 'not_reviewed', ${NOW_RIYADH}, ${NOW_RIYADH})`,
        [user.id, beneficiaryId, amount, values.transferred_on, prepared.path, prepared.hash, reference, repeated],
      );
    });
  } catch (error) {
    if (error instanceof FormError) return { errors: error.errors, values };

    throw error;
  }

  redirect('/my-transfers?created=1');
}

class FormError extends Error {
  constructor(public errors: FieldErrors) {
    super('form');
  }
}
