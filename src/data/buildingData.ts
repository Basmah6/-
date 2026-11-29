import { BuildingData } from '../types/navigationTypes';

export const BUILDINGS: BuildingData[] = [
  {
    id: 'uqu-cs-demo',
    name: 'مبنى كلية الحاسب الآلي ونظم المعلومات (نموذج تجريبي)',
    nameEn: 'College of Computer & Information Systems (Demo)',
    campus: 'المدينة الجامعية بالعابدية — جامعة أم القرى (نموذج محاكاة)',
    campusEn: 'Al-Abdiyah University City — Umm Al-Qura University (Simulation)',
    description:
      'نموذج تجريبي لمبنى أكاديمي مكون من ثلاثة طوابق يضم قاعات دراسية، معامل حاسب متخصصة، مكاتب إدارية، مصعدًا مركزيًا، ودرجين في الجناحين الشرقي والغربي.',
    descriptionEn:
      'A three-floor academic building demonstration featuring lecture halls, computer labs, administrative offices, a central elevator, and east/west staircases.',
    disclaimer:
      'بيانات توضيحية تجريبية لأغراض العرض ولا تمثل المخططات المعمارية الفعلية للجامعة.',
    disclaimerEn:
      'Illustrative demonstration data only; does not represent actual university architectural blueprints.',
    floorIds: ['cs-f0', 'cs-f1', 'cs-f2'],
    hasElevator: true,
    totalAreaSqm: 4200,
  },
  {
    id: 'uqu-lib-demo',
    name: 'مبنى المكتبة المركزية المساند (نموذج تجريبي)',
    nameEn: 'Central Library Annex Building (Demo)',
    campus: 'المدينة الجامعية بالعابدية — جامعة أم القرى (نموذج محاكاة)',
    campusEn: 'Al-Abdiyah University City — Umm Al-Qura University (Simulation)',
    description:
      'نموذج تجريبي لمبنى ذي ممر دائري حول فناء مركزي، يضم قاعات المطالعة، المكتبة الرقمية، غرف الدراسة الجماعية، والأرشيف عبر ثلاثة طوابق.',
    descriptionEn:
      'A ring-corridor library annex demonstration with a central courtyard, reading halls, digital labs, group study rooms, and archives across three floors.',
    disclaimer:
      'بيانات توضيحية تجريبية لأغراض العرض ولا تمثل المخططات المعمارية الفعلية للجامعة.',
    disclaimerEn:
      'Illustrative demonstration data only; does not represent actual university architectural blueprints.',
    floorIds: ['lib-f0', 'lib-f1', 'lib-f2'],
    hasElevator: true,
    totalAreaSqm: 3600,
  },
];
