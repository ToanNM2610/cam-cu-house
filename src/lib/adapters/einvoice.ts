/**
 * Standby E-Invoice Adapter Interface (VNPT / Viettel S-Invoice / MISA meInvoice)
 * Trả trạng thái "Chưa kết nối" khi chưa cấu hình chứng thư số / API hóa đơn điện tử.
 * Không mock số hóa đơn điện tử giả.
 */

export type EInvoiceProvider = 'VNPT' | 'VIETTEL_SINVOICE' | 'MISA_MEINVOICE';

export type AdapterConnectionStatus = 'Chưa kết nối' | 'Đã kết nối';

export interface IssueEInvoiceInput {
  orderCode: string;
  buyerName: string;
  buyerTaxCode?: string;
  buyerEmail?: string;
  buyerAddress?: string;
  totalAmountVnd: number;
  vatAmountVnd: number;
  items: Array<{
    name: string;
    quantity: number;
    unitPriceVnd: number;
    lineTotalVnd: number;
  }>;
}

export interface IssueEInvoiceResult {
  success: boolean;
  connected: boolean;
  status: AdapterConnectionStatus;
  provider: EInvoiceProvider;
  invoiceNumber?: string;
  lookupCode?: string;
  message: string;
}

export interface EInvoiceAdapter {
  readonly provider: EInvoiceProvider;
  getStatus(): Promise<{ connected: boolean; status: AdapterConnectionStatus; message: string }>;
  issueInvoice(input: IssueEInvoiceInput): Promise<IssueEInvoiceResult>;
}

class StandbyEInvoiceAdapter implements EInvoiceAdapter {
  readonly provider: EInvoiceProvider;

  constructor(provider: EInvoiceProvider) {
    this.provider = provider;
  }

  async getStatus(): Promise<{ connected: boolean; status: AdapterConnectionStatus; message: string }> {
    return {
      connected: false,
      status: 'Chưa kết nối',
      message: `Chưa kết nối nhà cung cấp hóa đơn điện tử ${this.provider}.`,
    };
  }

  async issueInvoice(_input: IssueEInvoiceInput): Promise<IssueEInvoiceResult> {
    return {
      success: false,
      connected: false,
      status: 'Chưa kết nối',
      provider: this.provider,
      message: `Chưa kết nối dịch vụ xuất hóa đơn điện tử ${this.provider}.`,
    };
  }
}

export function getEInvoiceAdapter(provider: EInvoiceProvider): EInvoiceAdapter {
  return new StandbyEInvoiceAdapter(provider);
}
