export const statuses: Record<string, [string, string]> = {
  READY: ["Prête", "جاهزة"],
  BLOCKED: ["Bloquée", "محجوبة"],
  TODO: ["À faire", "للتنفيذ"],
  IN_PROGRESS: ["En cours", "قيد التنظيف"],
  INSPECTION: ["À inspecter", "بانتظار التفتيش"],
  APPROVED: ["Approuvé", "معتمد"],
  REWORK: ["À reprendre", "تحتاج لإعادة التنظيف"],
  VACANT: ["Libre", "شاغرة"],
  OCCUPIED: ["Occupée", "مشغولة"],
  OPEN: ["Ouvert", "مفتوح"],
  WORKING: ["En intervention", "قيد الإصلاح"],
  RESOLVED: ["Résolu", "تم الإصلاح"],
  CLOSED: ["Clôturé", "مغلق"],
  LOW: ["Basse", "منخفضة"],
  NORMAL: ["Normale", "عادية"],
  HIGH: ["Haute", "مرتفعة"],
  URGENT: ["Urgente", "عاجلة"],
  OWNER: ["Propriétaire", "المالك"],
  MANAGER: ["Responsable", "مدير"],
  HOUSEKEEPER: ["Équipe ménage", "فريق التنظيف"],
  TECHNICIAN: ["Technicien", "فني"],
};
export const events: Record<string, [string, string]> = {
  assigned: ["Ménage attribué", "تم تعيين مهمة تنظيف"],
  start: ["Ménage commencé", "بدأ التنظيف"],
  submit: ["Ménage soumis", "أُرسل التنظيف للتفتيش"],
  approve: ["Inspection validée", "اعتُمد التفتيش"],
  rework: ["Retouche demandée", "طُلبت إعادة التنظيف"],
  issue: ["Incident signalé", "أُبلغ عن مشكلة"],
  work: ["Intervention commencée", "بدأ الإصلاح"],
  resolve: ["Réparation terminée", "انتهى الإصلاح"],
  close: ["Ticket clôturé", "أُغلق البلاغ"],
  comment: ["Commentaire ajouté", "أضيف تعليق"],
  dispatch: ["Ticket mis à jour", "حُدّث البلاغ"],
  roomCreate: ["Chambre ajoutée", "أضيفت غرفة"],
  roomEdit: ["Chambre modifiée", "عُدلت غرفة"],
  schedule: ["Horaires mis à jour", "حُدّثت المواعيد"],
  archive: ["Chambre archivée", "أُرشفت غرفة"],
  property: ["Paramètres mis à jour", "حُدّثت الإعدادات"],
  propertyCreate: ["Établissement ajouté", "أضيفت منشأة"],
  template: ["Modèle modifié", "عُدّل القالب"],
  member: ["Accès modifié", "عُدّلت الصلاحيات"],
  organization: ["Organisation modifiée", "عُدلت المؤسسة"],
};
const errors: Record<string, [string, string]> = {
  auth: [
    "Votre session a expiré. Reconnectez-vous.",
    "انتهت جلستك. سجّل الدخول مجدداً.",
  ],
  permission: [
    "Vous n’avez pas accès à cette action.",
    "ليست لديك صلاحية لتنفيذ هذا الإجراء.",
  ],
  conflict: [
    "Cette fiche a changé. Actualisez les données avant de réessayer.",
    "تغيّر هذا السجل. حدّث البيانات ثم أعد المحاولة.",
  ],
  invalid: ["Vérifiez les champs du formulaire.", "تحقق من الحقول في النموذج."],
  assignee: [
    "Cette personne ne peut pas être affectée ici.",
    "لا يمكن تعيين هذا الشخص هنا.",
  ],
  activeTask: ["Une affectation est déjà active.", "هناك مهمة نشطة بالفعل."],
  duplicate: ["Cette référence existe déjà.", "هذا المرجع موجود بالفعل."],
  checklist: [
    "Cochez toutes les étapes avant d’envoyer.",
    "أكمل جميع الخطوات قبل الإرسال.",
  ],
  reason: ["Indiquez un motif ou un commentaire.", "أدخل سبباً أو تعليقاً."],
  date: [
    "Vérifiez les horaires dans le fuseau de l’établissement.",
    "تحقق من المواعيد في التوقيت المحلي للمنشأة.",
  ],
  archiveActive: [
    "Terminez les tâches et interventions avant d’archiver cette chambre.",
    "أكمل المهام والإصلاحات قبل أرشفة الغرفة.",
  ],
  notFound: ["Ce contenu est introuvable.", "هذا المحتوى غير موجود."],
  photoLimit: [
    "Ajoutez jusqu’à 3 photos de 5 Mo par envoi et 9 par fiche.",
    "يمكن إرفاق ٣ صور بحجم ٥ ميغابايت لكل إرسال و٩ لكل سجل.",
  ],
  photoType: [
    "Choisissez une image JPEG, PNG ou WebP valide.",
    "اختر صورة JPEG أو PNG أو WebP صالحة.",
  ],
  network: [
    "Connexion indisponible. Vos saisies sont conservées.",
    "الاتصال غير متاح. تم الاحتفاظ بمدخلاتك.",
  ],
  signIn: [
    "Vérifiez votre adresse e-mail et votre mot de passe.",
    "تحقق من بريدك الإلكتروني وكلمة المرور.",
  ],
};
export const statusName = (key: string, ar: boolean) =>
  statuses[key]?.[Number(ar)] ?? key;
export const eventName = (key: string, ar: boolean) =>
  events[key]?.[Number(ar)] ?? key;
export const errorName = (key: string, ar: boolean) =>
  (errors[key] ?? errors.network)[Number(ar)];
