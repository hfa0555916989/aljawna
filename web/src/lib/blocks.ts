export type HeroButton = { label: string; url: string; style: 'primary' | 'secondary'; guests_only?: boolean };

export type Block =
  | { type: 'hero'; data: { title: string; lead?: string; show_counters?: boolean; buttons?: HeroButton[] } }
  | { type: 'rich_text'; data: { heading?: string; body: string } }
  | { type: 'image'; data: { path?: string; alt: string; caption?: string } }
  | { type: 'cards'; data: { heading?: string; items: { title: string; body?: string; link_url?: string; link_label?: string }[] } }
  | { type: 'steps'; data: { heading?: string; items: { title: string; body?: string }[] } }
  | { type: 'faq'; data: { heading?: string; items: { question: string; answer: string }[] } }
  | { type: 'counters'; data: { heading?: string; metrics: string[] } }
  | { type: 'divider'; data: Record<string, never> }
  | { type: 'initiatives'; data: { heading?: string; mode?: 'available' | 'latest'; limit?: number } }
  | { type: 'contact'; data: { heading?: string; phone?: string; show_form?: boolean } };

export const BLOCK_TYPES = ['hero', 'rich_text', 'image', 'cards', 'steps', 'faq', 'counters', 'divider', 'initiatives', 'contact'];
export const MAX_INITIATIVE_CARDS = 12;

export const METRIC_LABELS: Record<string, string> = {
  available: 'مبادرات متاحة',
  closed: 'مبادرات مغلقة',
  initiators: 'عدد المبادرين',
  receipts: 'عدد الإيصالات',
  total: 'إجمالي المحوَّل',
};

/** كتل مجهولة النوع تُهمل كما يفعل PageRenderer::prepare. */
export function validBlocks(raw: unknown): Block[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw.filter(
    (block): block is Block =>
      typeof block === 'object' && block !== null && BLOCK_TYPES.includes((block as { type?: string }).type ?? '') && typeof (block as { data?: unknown }).data === 'object',
  );
}

/** "التصميم الأساسي" للرئيسية (App\Services\BaseDesign::homeBlocks) عند غياب الصفحة من القاعدة. */
export function baseHomeBlocks(siteName: string): Block[] {
  return [
    {
      type: 'hero',
      data: {
        title: siteName,
        lead: 'مبادرة لدعم زواج عدد من المستفيدين المتزوجين المسجّلين. تختار مستفيدًا وتحوّل إلى حسابه البنكي مباشرة، والمال لا يمرّ عبر الموقع.',
        show_counters: true,
        buttons: [
          { label: 'تصفّح المبادرات', url: '/beneficiaries', style: 'primary' },
          { label: 'إنشاء حساب', url: '/register', style: 'secondary', guests_only: true },
        ],
      },
    },
    { type: 'initiatives', data: { heading: 'مبادرات تنتظر دعمك', mode: 'available', limit: 3 } },
    {
      type: 'rich_text',
      data: {
        heading: 'عن المبادرة',
        body: '<ul><li>لكل مستفيد حساب بنكي باسمه هو، ومبلغ مستهدف، وموعد مستهدف، وموعد مستحسن، وموعد زواج.</li><li>لا يوجد حساب مركزي للمبادرة، ولا يمرّ المال عبر الموقع؛ التحويل يتم مباشرة إلى حساب المستفيد.</li><li>كل ما يُجمع لمستفيد يُسلَّم له كاملًا، سواء بلغ الهدف أو لم يبلغه أو زاد عليه.</li></ul>',
      },
    },
    {
      type: 'steps',
      data: {
        heading: 'كيف تشارك',
        items: [
          { title: 'أنشئ حسابك', body: 'سجّل برقم جوالك واسمك الكامل.' },
          { title: 'اختر مستفيدًا وحوّل إليه', body: 'افتح صفحة المستفيد، وانسخ رقم حسابه أو الآيبان، وحوّل من تطبيق مصرفك مباشرة.' },
          { title: 'ارفع الإيصال', body: 'أرفق إيصال التحويل من لوحتك، فتدخل حوالتك الإحصائيات فورًا.' },
        ],
      },
    },
    {
      type: 'faq',
      data: {
        heading: 'أسئلة شائعة',
        items: [
          { question: 'هل يمرّ المال عبر الموقع؟', answer: 'لا. تحوّل من تطبيق مصرفك مباشرة إلى الحساب البنكي للمستفيد نفسه، ولا يوجد حساب مركزي للمبادرة.' },
          { question: 'متى تُحتسب حوالتي؟', answer: 'فور رفع إيصال التحويل من لوحتك، فتدخل الإحصائيات مباشرة.' },
          { question: 'ماذا لو زاد المجموع على المبلغ المستهدف؟', answer: 'كل ما يُجمع لمستفيد يُسلَّم له كاملًا، سواء بلغ الهدف أو لم يبلغه أو زاد عليه.' },
          { question: 'هل يظهر اسمي للعامة؟', answer: 'يظهر اسمك الأول فقط في قائمة أحدث المبادرات.' },
        ],
      },
    },
    { type: 'initiatives', data: { heading: 'أحدث المبادرات', mode: 'latest', limit: 3 } },
  ];
}
