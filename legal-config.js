const ZELYZE_LEGAL_CONFIG = {
  COMPANY_NAME: '[YOUR COMPANY NAME, LLC]',
  COMPANY_STATE: '[STATE, e.g., Delaware / Wyoming]',
  SUPPORT_EMAIL: 'support@zelyze.com',
  EFFECTIVE_DATE: 'January 1, 2027'
};

document.addEventListener('DOMContentLoaded', () => {
  const card = document.querySelector('.page-card');
  if (!card) return;
  let html = card.innerHTML;
  html = html
    .replaceAll('{{COMPANY_NAME}}', ZELYZE_LEGAL_CONFIG.COMPANY_NAME)
    .replaceAll('{{COMPANY_STATE}}', ZELYZE_LEGAL_CONFIG.COMPANY_STATE)
    .replaceAll('{{SUPPORT_EMAIL}}', ZELYZE_LEGAL_CONFIG.SUPPORT_EMAIL)
    .replaceAll('{{EFFECTIVE_DATE}}', ZELYZE_LEGAL_CONFIG.EFFECTIVE_DATE);
  card.innerHTML = html;
});
