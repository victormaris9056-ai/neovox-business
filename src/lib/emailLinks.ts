export const SALES_EMAIL = 'neovoxai.official@gmail.com';

export interface SalesEmailParams {
  plan?: 'enterprise' | 'corporate' | string;
  companyName?: string;
  workEmail?: string;
  phoneNumber?: string;
  branchesCount?: string;
  message?: string;
}

export function getSalesSubject(plan?: string): string {
  if (plan === 'corporate') {
    return 'NEOVOX Corporate Inquiry - I want to discuss Corporate Plan';
  }
  return 'NEOVOX Enterprise Inquiry - I want to discuss Enterprise Plan';
}

export function getSalesBody(params: SalesEmailParams = {}): string {
  const lines = [
    'Hello NEOVOX Team,',
    '',
    `Company Name: ${params.companyName ? params.companyName : ''}`,
    `Work Email: ${params.workEmail ? params.workEmail : ''}`,
    `Phone Number: ${params.phoneNumber ? params.phoneNumber : ''}`,
    `Branches / Sites: ${params.branchesCount ? params.branchesCount : ''}`,
    '',
    `Message:${params.message ? ` ${params.message}` : ''}`,
  ];
  return lines.join('\n');
}

export function buildSalesMailtoUrl(params: SalesEmailParams = {}): string {
  const subject = encodeURIComponent(getSalesSubject(params.plan));
  const body = encodeURIComponent(getSalesBody(params));
  return `mailto:${SALES_EMAIL}?subject=${subject}&body=${body}`;
}

export function buildGmailComposeUrl(params: SalesEmailParams = {}): string {
  const su = encodeURIComponent(getSalesSubject(params.plan));
  const body = encodeURIComponent(getSalesBody(params));
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(SALES_EMAIL)}&su=${su}&body=${body}`;
}

export function triggerMailtoLink(mailtoUrl: string): void {
  const link = document.createElement('a');
  link.href = mailtoUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
