import type { BookingSelection } from '../concerts/bookingService';

const apiBaseUrl = import.meta.env.VITE_FAIRTICKET_API_BASE_URL?.replace(/\/+$/, '') ?? '';
const requestTimeoutMs = 10_000;

const demoIdentities = {
  'DEMO-A': { name: 'Amy', identity: 'TEST002' },
  'DEMO-B': { name: 'John', identity: 'TEST003' },
} as const;

export type AntiScalpingDecision = 'LOW' | 'MEDIUM' | 'HIGH' | 'IDENTITY_REJECTED';
export type AntiScalpingPurpose = 'GENERAL' | 'OFFICIAL_RELEASE';

export interface AntiScalpingAssessment {
  decision: AntiScalpingDecision;
  message: string;
  challengeId?: string;
}

interface ApiBookingRequest extends BookingSelection {
  name: string;
  identity: string;
  area: 'A' | 'B' | 'C';
  requestId: string;
  purchaseType: AntiScalpingPurpose;
  releaseId?: string;
}

interface ApiResponse {
  success: boolean;
  decision: string;
  message: string;
  requireVerification: boolean;
  challengeId?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function areaForZone(zoneId: string): 'A' | 'B' | 'C' {
  const suffix = zoneId.slice(-1);
  if (suffix === 'A' || suffix === 'B' || suffix === 'C') return suffix;
  throw new Error('票區資料無法對應 FairTicket 測試票區。');
}

function bookingRequest(
  selection: BookingSelection,
  memberId: string,
  requestId: string,
  purchaseType: AntiScalpingPurpose,
  releaseId?: string,
): ApiBookingRequest {
  if (!Object.prototype.hasOwnProperty.call(demoIdentities, memberId)) {
    throw new Error('目前示範會員沒有 FairTicket 測試身分對應。');
  }
  const identity = demoIdentities[memberId as keyof typeof demoIdentities];
  return {
    ...selection,
    ...identity,
    area: areaForZone(selection.zoneId),
    requestId,
    purchaseType,
    ...(releaseId ? { releaseId } : {}),
  };
}

async function postJson(path: string, body: unknown, signal?: AbortSignal): Promise<ApiResponse> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), requestTimeoutMs);
  const abortRequest = () => controller.abort();
  signal?.addEventListener('abort', abortRequest, { once: true });
  if (signal?.aborted) controller.abort();
  try {
    let response: Response;
    try {
      response = await fetch(`${apiBaseUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (error) {
      if (signal?.aborted) throw new Error('後端請求已取消，未放行購票。');
      if (controller.signal.aborted) {
        throw new Error('FairTicket 後端連線逾時，未放行購票。');
      }
      throw new Error(
        error instanceof Error
          ? `無法連線 FairTicket 後端：${error.message}`
          : '無法連線 FairTicket 後端，未放行購票。',
      );
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      if (signal?.aborted) throw new Error('後端請求已取消，未放行購票。');
      if (controller.signal.aborted) {
        throw new Error('FairTicket 後端連線逾時，未放行購票。');
      }
      if (!response.ok) {
        throw new Error(`FairTicket API HTTP ${response.status}：回應不是有效 JSON。`);
      }
      throw new Error('FairTicket 後端回應不是有效 JSON，未放行購票。');
    }
    if (!response.ok) {
      const message = isRecord(payload) && typeof payload.message === 'string'
        ? payload.message
        : '後端拒絕此請求。';
      throw new Error(`FairTicket API HTTP ${response.status}：${message}`);
    }
    if (
      !isRecord(payload)
      || typeof payload.success !== 'boolean'
      || typeof payload.decision !== 'string'
      || typeof payload.message !== 'string'
      || typeof payload.requireVerification !== 'boolean'
      || (payload.challengeId !== undefined && typeof payload.challengeId !== 'string')
    ) {
      throw new Error('FairTicket 後端回應格式無效，未放行購票。');
    }
    return {
      success: payload.success,
      decision: payload.decision,
      message: payload.message,
      requireVerification: payload.requireVerification,
      ...(typeof payload.challengeId === 'string' ? { challengeId: payload.challengeId } : {}),
    };
  } finally {
    window.clearTimeout(timeout);
    signal?.removeEventListener('abort', abortRequest);
  }
}

export async function assessBooking(
  selection: BookingSelection,
  memberId: string,
  requestId: string,
  purchaseType: AntiScalpingPurpose = 'GENERAL',
  releaseId?: string,
  signal?: AbortSignal,
): Promise<AntiScalpingAssessment> {
  const payload = await postJson(
    '/api/integration/preflight',
    bookingRequest(selection, memberId, requestId, purchaseType, releaseId),
    signal,
  );
  if (payload.decision === 'IDENTITY_REJECTED' && !payload.success) {
    return { decision: 'IDENTITY_REJECTED', message: payload.message };
  }
  if (!payload.success) {
    throw new Error(payload.message || '後端未允許此購票請求。');
  }
  if (payload.decision === 'LOW' && !payload.requireVerification) {
    return { decision: 'LOW', message: payload.message };
  }
  if (
    payload.decision === 'MEDIUM'
    && payload.requireVerification
    && payload.challengeId
  ) {
    return {
      decision: 'MEDIUM',
      message: payload.message,
      challengeId: payload.challengeId,
    };
  }
  if (payload.decision === 'HIGH' && !payload.requireVerification) {
    return { decision: 'HIGH', message: payload.message };
  }
  throw new Error('FairTicket 後端風險決策欄位不一致，未放行購票。');
}

export async function verifyBookingOtp(
  selection: BookingSelection,
  memberId: string,
  requestId: string,
  challengeId: string,
  code: string,
  purchaseType: AntiScalpingPurpose = 'GENERAL',
  releaseId?: string,
  signal?: AbortSignal,
): Promise<{ success: boolean; message: string }> {
  const payload = await postJson('/api/integration/verify', {
    booking: bookingRequest(selection, memberId, requestId, purchaseType, releaseId),
    challengeId,
    code,
  }, signal);
  if (payload.decision === 'VERIFIED' && payload.success) {
    return { success: true, message: payload.message };
  }
  if (
    (payload.decision === 'OTP_REJECTED' || payload.decision === 'IDENTITY_REJECTED')
    && !payload.success
  ) {
    return { success: false, message: payload.message };
  }
  throw new Error(payload.message || 'FairTicket OTP 回應無效，未放行購票。');
}
