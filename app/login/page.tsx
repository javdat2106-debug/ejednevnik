import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";

export default async function LoginPage() {
  if (await auth()) redirect("/");

  return (
    <>
      <h1>Вход в ежедневник</h1>
      <form
        action={async () => {
          "use server";
          await signIn("google", { redirectTo: "/" });
        }}
      >
        <button type="submit">Войти через Google</button>
      </form>
    </>
  );
}
