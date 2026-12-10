import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

// ── Security: Fail fast if NEXTAUTH_SECRET is missing ────────────────────────
if (!process.env.NEXTAUTH_SECRET) {
  throw new Error(
    "FATAL: NEXTAUTH_SECRET environment variable is not set. " +
    "This is required to sign session cookies. " +
    "Generate one with: openssl rand -base64 32"
  );
}

const DEFAULT_API_URL = "http://localhost:8080/api/v1";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        userid: { label: "ITS ID", type: "text" },
        userpass: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.userid || !credentials?.userpass) {
          return null;
        }

        const API_URL =
          process.env.NEXT_PUBLIC_API_URL ||
          process.env.NEXT_API_URL ||
          DEFAULT_API_URL;
        try {
          const res = await fetch(`${API_URL}/users/authentication/login`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(API_URL.includes("ngrok") ? { "ngrok-skip-browser-warning": "true" } : {}),
            },
            body: JSON.stringify({
              userid: credentials.userid,
              userpass: credentials.userpass,
            }),
          });

          const data = await res.json();

          if (res.ok && data.token) {
            // We need to decode the token to get the user info
            const tokenBase64Url = data.token.split('.')[1];
            const tokenBase64 = tokenBase64Url.replace(/-/g, '+').replace(/_/g, '/');
            const tokenPayload = JSON.parse(Buffer.from(tokenBase64, 'base64').toString());

            // Only allow rootadmin or superadmin to log into the admin panel
            if (tokenPayload.role !== 'rootadmin' && tokenPayload.role !== 'superadmin') {
                throw new Error("Unauthorized role");
            }

            return {
              id: tokenPayload.sub || tokenPayload._id || tokenPayload.userid,
              userid: tokenPayload.userid,
              role: tokenPayload.role,
              tenantId: tokenPayload.tenantId || null,
              accessToken: data.token,
              mustChangePassword: data.mustChangePassword || false,
            };
          }
          return null;
        } catch (e) {
          console.error("Auth error:", e);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.userid = user.userid;
        token.role = user.role;
        token.tenantId = user.tenantId;
        token.accessToken = user.accessToken;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id;
        session.user.userid = token.userid;
        session.user.role = token.role;
        session.user.tenantId = token.tenantId;
        session.user.accessToken = token.accessToken;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
};
