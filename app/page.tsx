"use client";

import { supabase } from "../lib/supabase";

export default function HomePage() {
  const signInWithGoogle = async () => {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: "http://localhost:3000/dashboard",
      },
    });
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-md text-center">
        <h1 className="text-3xl font-bold mb-3">Kanban Task Manager</h1>
        <p className="text-gray-600 mb-6">
          Ứng dụng quản lý công việc cá nhân dạng Kanban
        </p>

        <button
          onClick={signInWithGoogle}
          className="w-full bg-blue-600 text-white py-3 rounded-xl hover:bg-blue-700"
        >
          Đăng nhập với Google
        </button>
      </div>
    </main>
  );
}