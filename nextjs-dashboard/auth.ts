//Used to authenticate users with the help of providers
//runs on nodejs runtime
import NextAuth from "next-auth";
import { authConfig } from "./auth.config";
import Credentials from "next-auth/providers/credentials";
import z from "zod";
import type { User } from "@/app/lib/definitions";
import bcrypt from "bcrypt";
import postgres from "postgres";

const sql = postgres(process.env.POSTGRES_URL!, { ssl: "require" });

async function getUser(email: string): Promise<User | undefined> {
  try {
    const user = await sql<User[]>`SELECT * FROM users WHERE email=${email}`;
    return user[0];
  } catch (error) {
    console.error("Failed to fetch user:", error);
    throw new Error("Failed to fetch user.");
  }
}

export const { auth, signIn, signOut } = NextAuth({
  ...authConfig,
  //Used to tell Nextauth how to verify credentials e.g through email/password or google
  //we normally configure providers to return either user or null
  providers: [
    Credentials({
      async authorize(credentials) {
        //verify credentials with zod
        const parsedCredentials = z
          .object({ email: z.string().email(), password: z.string().min(6) })
          .safeParse(credentials);

        if (parsedCredentials.success) {
          const { email, password } = parsedCredentials.data;

          const user = await getUser(email);
          if (!user) return null;

          const passwordsMatch = await bcrypt.compare(password, user.password);
          if (passwordsMatch) return user;
        }

        // If we are unable to get or validate the user i.e we return null from provider, Nextauth will thorw an AuthError
        // which we will catch and handle in our server action when we call signIn
        console.log("Invalid credentials");
        return null;
      },
    }),
  ],
});
