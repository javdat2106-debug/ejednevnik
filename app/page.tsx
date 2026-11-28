import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";

export default async function Home() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <>
      <h1>Ежедневник</h1>
      <p>Вы вошли как {session.user.name} ({session.user.email})</p>
      <form
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/login" });
        }}
      >
        <button type="submit">Выйти</button>
      </form>
    </>
  );
}
