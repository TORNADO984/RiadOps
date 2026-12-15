import { getAccess, identity, OpsError, requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import { csvCell, localDateTime } from "@/lib/domain";
import { workspace } from "@/lib/workspace";
import { statusName } from "@/lib/i18n";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await identity(request.headers);
    const { id } = await context.params;
    const { role } = await getAccess(db, user.id, id);
    requireRole(role, "supervisor");
    const data = await workspace(user.id, id);
    const ar = new URL(request.url).searchParams.get("lang") === "ar";
    const rows = [
      ar
        ? [
            "الغرفة",
            "الاسم",
            "المنطقة",
            "الجاهزية",
            "التنظيف",
            "الإشغال",
            "الوصول المتوقع",
            "المغادرة المتوقعة",
            "الصيانة المانعة",
          ]
        : [
            "Numéro",
            "Chambre",
            "Zone",
            "Disponibilité",
            "Ménage",
            "Occupation",
            "Arrivée prévue",
            "Départ prévu",
            "Blocage maintenance",
          ],
      ...data.rooms.map((room) => [
        room.number,
        room.name,
        room.zone,
        statusName(room.readiness ?? "TODO", ar),
        statusName(room.tasks[0]?.status ?? "TODO", ar),
        statusName(room.occupancy, ar),
        room.arrival && localDateTime(room.arrival, data.property.timezone),
        room.departure && localDateTime(room.departure, data.property.timezone),
        room.tickets
          .filter((ticket) => ticket.blocking && ticket.status !== "CLOSED")
          .map((ticket) => ticket.title)
          .join(" / "),
      ]),
    ];
    return new Response(
      "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n"),
      {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition":
            'attachment; filename="riadops-' + data.day + '.csv"',
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch (error) {
    if (error instanceof OpsError)
      return new Response(null, { status: error.status });
    console.error(error);
    return new Response(null, { status: 500 });
  }
}
