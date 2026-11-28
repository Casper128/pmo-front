import { TimeRecordDomainService } from '@domain/time-records/services/time-record-domain.service';
import { recordsToImportText } from '@domain/time-records/services/import-text-format';
import { FakeAppParameters } from '@test/fakes/fake-app-parameters';
import { makeDraft } from '@test/fakes/drafts-fixtures';

const domain = new TimeRecordDomainService(new FakeAppParameters());

describe('recordsToImportText', () => {
  it('agrupa fechas, usa horas AM/PM y conserva el orden, los huecos y horarios duplicados', () => {
    const records = [
      makeDraft({ horaIni: '00:00', horaFin: '01:00', desc: 'Medianoche' }),
      makeDraft({ horaIni: '12:00', horaFin: '13:00', desc: 'Mediodía' }),
      makeDraft({ horaIni: '12:00', horaFin: '13:00', desc: 'Otro registro' }),
      makeDraft({ fecha: '2026-09-10', horaIni: '23:00', horaFin: '23:59', desc: 'Cierre' }),
    ];
    const text = recordsToImportText(records);
    expect(text).toBe('09/09/2026\n12:00AM-1:00AM | Medianoche\n12:00PM-1:00PM | Mediodía\n12:00PM-1:00PM | Otro registro\n\n10/09/2026\n11:00PM-11:59PM | Cierre');
    expect(domain.validateImportText(text)).toEqual([]);
    expect(domain.parseText(text).map(({ fecha, horaIni, horaFin, desc }) => ({ fecha, horaIni, horaFin, desc })))
      .toEqual(records.map(({ fecha, horaIni, horaFin, desc }) => ({ fecha, horaIni, horaFin, desc })));
  });

  it.each(['Revisión | ajustes; cierre', 'Primera línea\nSegunda línea', '"Texto citado" y \\ruta', ' Texto con espacios '])(
    'recupera exactamente la descripción %j sin crear registros o columnas extra', (desc) => {
      const text = recordsToImportText([makeDraft({ desc, funcional: 'No se conserva', ricef: 'Tampoco' })]);
      expect(domain.validateImportText(text)).toEqual([]);
      expect(domain.parseText(text)).toMatchObject([{ desc, observacion: desc, funcional: '', ricef: '', cliente: '', gestionId: '', tipoHora: 'Laboral' }]);
    },
  );

  it('mantiene el formato anterior con punto y coma e inicio heredado', () => {
    const text = '09/09/2026;7:30AM-9:00AM | Actividad | Funcional | RICEF;-10:30AM | Otra actividad';
    expect(domain.validateImportText(text)).toEqual([]);
    expect(domain.parseText(text)).toMatchObject([
      { desc: 'Actividad', funcional: 'Funcional', ricef: 'RICEF' },
      { desc: 'Otra actividad', horaIni: '09:00', horaFin: '10:30' },
    ]);
  });

  it('avisa si se dañan las comillas al editar', () => {
    expect(domain.validateImportText('09/09/2026\n7:30AM-9:00AM | "Texto sin cierre')).toEqual([
      'Cierra las comillas de la descripción antes de procesar.',
    ]);
    expect(domain.validateImportText('09/09/2026\n7:30AM-9:00AM | "Texto" extra')).toEqual([
      'Linea 2: revisa las comillas de la descripción',
    ]);
  });
});
