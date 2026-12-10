/**
 * Standby Shipping Carrier Adapter Interface (GHN / GHTK / Viettel Post)
 * Trả trạng thái "Chưa kết nối" khi chưa cấu hình API key đơn vị vận chuyển thực tế.
 * Không mock mã vận đơn hoặc phí ship giả.
 */

export type ShippingCarrierProvider = 'GHN' | 'GHTK' | 'VIETTEL_POST' | 'SELF_DELIVERY';

export type AdapterConnectionStatus = 'Chưa kết nối' | 'Đã kết nối';

export interface ShippingQuoteInput {
  toProvince: string;
  toDistrict: string;
  weightGrams: number;
  orderValueVnd: number;
}

export interface ShippingQuoteResult {
  success: boolean;
  connected: boolean;
  status: AdapterConnectionStatus;
  carrier: ShippingCarrierProvider;
  feeVnd?: number;
  estimatedDays?: string;
  message: string;
}

export interface CreateShipmentInput {
  orderCode: string;
  recipientName: string;
  recipientPhone: string;
  address: string;
  codAmountVnd: number;
  weightGrams: number;
}

export interface CreateShipmentResult {
  success: boolean;
  connected: boolean;
  status: AdapterConnectionStatus;
  carrier: ShippingCarrierProvider;
  trackingCode?: string;
  message: string;
}

export interface ShippingCarrierAdapter {
  readonly carrier: ShippingCarrierProvider;
  getStatus(): Promise<{ connected: boolean; status: AdapterConnectionStatus; message: string }>;
  quoteFee(input: ShippingQuoteInput): Promise<ShippingQuoteResult>;
  createShipment(input: CreateShipmentInput): Promise<CreateShipmentResult>;
}

class StandbyShippingCarrierAdapter implements ShippingCarrierAdapter {
  readonly carrier: ShippingCarrierProvider;

  constructor(carrier: ShippingCarrierProvider) {
    this.carrier = carrier;
  }

  async getStatus(): Promise<{ connected: boolean; status: AdapterConnectionStatus; message: string }> {
    return {
      connected: false,
      status: 'Chưa kết nối',
      message: `Chưa kết nối đơn vị vận chuyển ${this.carrier}. Hiện đang sử dụng biểu phí khu vực nội bộ.`,
    };
  }

  async quoteFee(_input: ShippingQuoteInput): Promise<ShippingQuoteResult> {
    return {
      success: false,
      connected: false,
      status: 'Chưa kết nối',
      carrier: this.carrier,
      message: `Chưa kết nối API báo giá ${this.carrier}.`,
    };
  }

  async createShipment(_input: CreateShipmentInput): Promise<CreateShipmentResult> {
    return {
      success: false,
      connected: false,
      status: 'Chưa kết nối',
      carrier: this.carrier,
      message: `Chưa kết nối API tạo vận đơn ${this.carrier}.`,
    };
  }
}

export function getShippingCarrierAdapter(
  carrier: ShippingCarrierProvider
): ShippingCarrierAdapter {
  return new StandbyShippingCarrierAdapter(carrier);
}
