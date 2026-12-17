import { cookies, headers } from "next/headers";
import { auth, demoAllowed } from "@/lib/auth";
import { OpsError, propertiesFor } from "@/lib/access";
import { workspace } from "@/lib/workspace";
import { SignIn } from "./signin";
import { Office } from "./office";
import { Maison } from "./maison";

export const dynamic = "force-dynamic";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const fields = await searchParams;
  if (!fields.staff && !fields.p && !fields.view) return <Maison />;
  const locale = (await cookies()).get("riadops-language")?.value;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session)
    return <SignIn demo={demoAllowed()} initialAr={locale === "ar"} />;
  const properties = await propertiesFor(session.user.id);
  const propertyId =
    typeof fields.p === "string" ? fields.p : properties[0]?.id;
  if (!propertyId)
    return <SignIn demo={false} initialAr={locale === "ar"} noProperty />;
  const subject =
    fields.view === "rooms"
      ? fields.room
      : fields.view === "maintenance"
        ? fields.ticket
        : undefined;
  const data = await workspace(
    session.user.id,
    propertyId,
    fields.view === "reports",
    typeof subject === "string" ? subject : undefined,
  ).catch((error) => {
    if (error instanceof OpsError && error.status === 403) return null;
    throw error;
  });
  if (!data) return <SignIn demo={false} initialAr={locale === "ar"} denied />;
  return (
    <Office
      key={propertyId}
      data={JSON.parse(JSON.stringify(data))}
      name={session.user.name}
      initialAr={(locale ?? data.property.language) === "ar"}
    />
  );
}
