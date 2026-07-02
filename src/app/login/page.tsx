"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const [userid, setUserid] = useState("");
  const [userpass, setUserpass] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        redirect: false,
        userid,
        userpass,
      });

      if (res?.error) {
        setError("Invalid ITS ID or Password");
      } else {
        router.push("/");
      }
    } catch (err) {
      setError("An error occurred during login.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex items-center justify-center min-h-screen">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <Image 
          src="/bg-image.jpg"
          alt="Background"
          fill
          className="object-cover brightness-[0.3]"
          priority
        />
      </div>

      <div className="relative z-10 w-full max-w-md flex flex-col items-center">
        {/* Floating Logo */}
        <div className="w-24 h-24 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center overflow-hidden shadow-2xl border-4 border-white/20 z-20 translate-y-12">
          <Image src="/logo.png" alt="Zakereen Logo" width={96} height={96} className="object-cover" />
        </div>

        {/* Glassmorphism Card */}
        <div className="w-full pt-16 pb-10 px-8 space-y-8 bg-white/10 backdrop-blur-md rounded-[2.5rem] border border-white/20 shadow-2xl relative overflow-hidden">
          
          <div className="relative z-10 flex flex-col items-center text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-white drop-shadow-md">Zakereen Admin</h2>
            <p className="mt-2 text-sm text-white/80 font-medium">Sign in with your Root Admin ITS ID</p>
          </div>

          <form onSubmit={handleSubmit} className="relative z-10 space-y-6">
            {error && (
              <div className="p-3 text-sm text-white bg-red-500/80 backdrop-blur-md border border-red-500/50 rounded-xl text-center font-bold shadow-sm">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-semibold text-white drop-shadow-sm" htmlFor="userid">ITS ID</label>
              <input
                id="userid"
                type="text"
                required
                value={userid}
                onChange={(e) => setUserid(e.target.value)}
                className="w-full px-4 py-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-white/50 focus:bg-white/20 transition-all text-white font-medium placeholder:text-white/40"
                placeholder="e.g. 12345678"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-white drop-shadow-sm" htmlFor="userpass">Password</label>
              <input
                id="userpass"
                type="password"
                required
                value={userpass}
                onChange={(e) => setUserpass(e.target.value)}
                className="w-full px-4 py-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-white/50 focus:bg-white/20 transition-all text-white font-medium placeholder:text-white/40"
                placeholder="••••••••"
              />
            </div>

            <Button
              type="submit"
              className="w-full py-6 rounded-xl text-md font-bold mt-4 bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg hover:shadow-xl transition-all hover:-translate-y-0.5 active:translate-y-0"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
