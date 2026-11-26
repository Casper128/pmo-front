import type { TimeRecord } from '@domain/time-records/models/time-record.model';
import { interpretRegistration } from '../registration-outcome';
import type { RegisterTimeRecordUseCase } from './register-time-record.use-case';

export interface SendResult {
  enviados: number;
  errores: number;
  enviadosIndices: number[];
  erroresIndices: number[];
  logs: SendRecordLog[];
}

export interface SendRecordLog {
  index: number;
  ok: boolean;
  identificador: string;
  response?: unknown;
  errorMessage?: string;
}

// La espera empieza al finalizar el intento anterior.
export const SEND_DELAY_MS = 2500;
export const SEND_BACKOFF_MS = 5000;

function delayAfter(status: unknown): number {
  return typeof status === 'number' && (status === 429 || status >= 500)
    ? SEND_BACKOFF_MS
    : SEND_DELAY_MS;
}

/** Espera `ms` milisegundos; si `signal` se aborta, rechaza de inmediato con `signal.reason`. */
function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    const onAbort = () => {
      clearTimeout(timeout);
      reject(signal?.reason);
    };
    const timeout = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export class SendAllRecordsUseCase {
  private readonly registerRecord: Pick<RegisterTimeRecordUseCase, 'execute'>;

  constructor(registerRecord: Pick<RegisterTimeRecordUseCase, 'execute'>) {
    this.registerRecord = registerRecord;
  }

  /**
   * Envía los registros uno a uno, con una pausa después de cada intento. Un
   * error en un registro no detiene el lote. `onProgress` se invoca tras cada intento.
   * `signal` sustituye a `unsubscribe`: se revisa antes de cada registro y durante la espera (no
   * cancela una petición ya enviada); al abortar, la promesa rechaza con `signal.reason`.
   * El lote se copia al inicio: mutar `records` durante el envío no salta registros ni desalinea
   * `log.index` (los índices se refieren siempre al lote original).
   */
  async execute(
    records: TimeRecord[],
    onProgress?: (log: SendRecordLog) => void,
    signal?: AbortSignal,
  ): Promise<SendResult> {
    const acc: SendResult = {
      enviados: 0,
      errores: 0,
      enviadosIndices: [],
      erroresIndices: [],
      logs: [],
    };

    const batch = [...records];
    let wait = SEND_DELAY_MS;
    for (const [index, record] of batch.entries()) {
      signal?.throwIfAborted();
      if (index > 0) await delay(wait, signal);

      const { log, status } = await this.attempt(record, index);
      wait = delayAfter(status);
      onProgress?.(log);
      acc.logs.push(log);
      if (log.ok) {
        acc.enviados += 1;
        acc.enviadosIndices.push(log.index);
      } else {
        acc.errores += 1;
        acc.erroresIndices.push(log.index);
      }
    }

    return acc;
  }

  /** Registra un tiempo y construye su log una sola vez; un error no se propaga, se refleja en el log. */
  private async attempt(record: TimeRecord, index: number): Promise<{ log: SendRecordLog; status: unknown }> {
    try {
      const response = await this.registerRecord.execute(record);
      const outcome = interpretRegistration(response);
      return {
        status: response?.status,
        log: {
          index,
          ok: outcome.ok,
          identificador: outcome.identifier || this.fallbackIdentifier(record, index),
          response: response || undefined,
          errorMessage: outcome.ok ? undefined : outcome.message,
        },
      };
    } catch (error: unknown) {
      const status = error && typeof error === 'object' && 'status' in error ? error.status : undefined;
      return {
        status,
        log: {
          index,
          ok: false,
          identificador: this.fallbackIdentifier(record, index),
          errorMessage: this.errorMessage(error),
        },
      };
    }
  }

  private errorMessage(error: unknown): string {
    if (!error || typeof error !== 'object') return 'Error al registrar';
    const value = error as Record<string, unknown>;
    const body = value['error'];
    if (body && typeof body === 'object') {
      const details = body as Record<string, unknown>;
      const message = [details['mensaje'], details['message'], details['error']].find(
        (candidate) => typeof candidate === 'string' && candidate.trim(),
      );
      if (typeof message === 'string') return message;
    }
    return String(value['message'] || value['statusText'] || 'Error al registrar');
  }

  private fallbackIdentifier(record: TimeRecord | undefined, index: number): string {
    return record?.solicitud || record?.desc || `Registro ${index + 1}`;
  }
}
