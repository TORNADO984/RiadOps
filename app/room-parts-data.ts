import type { RoomData } from "@/lib/workspace";
import { roomParts, type RoomPart } from "./room-stage";

const roomPartClues: Record<RoomPart, RegExp> = {
  bed: /\b(lit|literie|matelas|oreiller|bed|mattress)\b|سرير|مرتبة|وساد/i,
  linen:
    /linge|rideau|drap|serviette|tissu|linen|towel|curtain|أغطية|الاغطية|منشف|ستار/i,
  bath: /bain|lavabo|douche|sanitaire|robinet|plomberie|toilette|sink|shower|bath|حمام|مغسل|مرحاض|صنبور/i,
  terrace:
    /\ba[eé]rer|a[eé]ration|fen[eê]tre|terrasse|balcon|window|balcony|piscine|jardin|patio|pergola|garden|pool|تهوي|شرف|نافذ|مسبح|حديقة|فناء/i,
  furniture:
    /meuble|mobilier|fourniture|chaise|applique|lampe|furniture|lamp|أثاث|اثاث|مستلزم|مصباح|كرسي/i,
  floor:
    /plancher|carrelage|zellige|\b(sols?|tapis|floor|carpet)\b|أرضي|ارضي|زليج|سجاد/i,
  walls:
    /tadelakt|pl[aâ]tre|peinture|cloison|fissure|\b(murs?|walls?)\b|جدار|جدران|طلاء|شقوق/i,
  climate:
    /climatisation|chauffage|ventilateur|thermostat|radiateur|air condition|تكييف|تدفئة|مروح/i,
  mirror: /miroir|glace|mirror|مرآة|مرايا/i,
};

export function openRoomTickets(room: RoomData) {
  return room.tickets
    .filter((ticket) => ticket.status !== "CLOSED")
    .sort((a, b) => Number(b.blocking) - Number(a.blocking));
}

export function relatedChecks(
  room: RoomData,
  part: RoomPart,
  ar: boolean,
  checked?: number[],
) {
  const task = room.tasks[0];
  return (
    task?.checklist
      .map((label, index) => ({
        label: ar ? task.checklistAr[index] || label : label,
        matches: roomPartClues[part].test(
          label + " " + (task.checklistAr[index] ?? ""),
        ),
        done: (checked ?? task.checked).includes(index),
        index,
      }))
      .filter(({ matches }) => matches) ?? []
  );
}

export function relatedTickets(tickets: RoomData["tickets"], part: RoomPart) {
  return tickets.filter((ticket) =>
    roomPartClues[part].test(ticket.title + " " + ticket.description),
  );
}

export function roomPartMarkers(
  room: RoomData,
  tickets: RoomData["tickets"],
  ar: boolean,
  checked?: number[],
) {
  const markers: Partial<Record<RoomPart, "warning" | "work" | "done">> = {};
  for (const { id } of roomParts) {
    const issues = relatedTickets(tickets, id);
    const checks = relatedChecks(room, id, ar, checked);
    if (issues.some((ticket) => ticket.blocking)) markers[id] = "warning";
    else if (issues.length || checks.some((step) => !step.done))
      markers[id] = "work";
    else if (checks.length) markers[id] = "done";
  }
  return markers;
}
