import "./globals.css";

export const metadata = {
  title: "Kanban Task Manager",
  description: "Ứng dụng quản lý công việc cá nhân dạng Kanban",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}