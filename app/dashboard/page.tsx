"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";

type TaskStatus = "todo" | "doing" | "done";
type TaskPriority = "Low" | "Medium" | "High";

type Task = {
  id: string;
  created_at: string;
  user_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "Việc cần làm",
  doing: "Đang làm",
  done: "Xong",
};

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  High: "bg-red-100 text-red-700 border border-red-200",
  Medium: "bg-blue-100 text-blue-700 border border-blue-200",
  Low: "bg-orange-100 text-orange-700 border border-orange-200",
};

function formatDate(dateString: string) {
  const date = new Date(dateString);
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function getNextStatus(status: TaskStatus): TaskStatus {
  if (status === "todo") return "doing";
  if (status === "doing") return "done";
  return "todo";
}

function getMoveLabel(status: TaskStatus) {
  if (status === "todo") return "Chuyển sang Đang làm";
  if (status === "doing") return "Chuyển sang Xong";
  return "Chuyển về Cần làm";
}

function getPriorityLabel(priority: TaskPriority) {
  if (priority === "High") return "Ưu tiên cao";
  if (priority === "Medium") return "Trung bình";
  return "Thấp";
}

function getAvatarText(title: string) {
  return title.trim().charAt(0).toUpperCase() || "T";
}

export default function DashboardPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("Medium");

  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<"All" | TaskPriority>("All");

  useEffect(() => {
    void initPage();
  }, []);

  useEffect(() => {
    if (!userId) return;
    void fetchTasks();

    const channel = supabase
      .channel("tasks-realtime-dashboard")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks" },
        () => {
          void fetchTasks();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  async function initPage() {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
      window.location.href = "/";
      return;
    }

    setUserId(data.user.id);
  }

  async function fetchTasks() {
    setLoading(true);

    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Lỗi lấy tasks:", error.message);
      setLoading(false);
      return;
    }

    setTasks((data as Task[]) || []);
    setLoading(false);
  }

  async function addTask() {
    if (!title.trim()) {
      alert("Tên task không được để trống.");
      return;
    }

    if (!userId) {
      alert("Không tìm thấy người dùng đăng nhập.");
      return;
    }

    const { error } = await supabase.from("tasks").insert([
      {
        user_id: userId,
        title: title.trim(),
        description: description.trim() || null,
        priority,
        status: "todo",
      },
    ]);

    if (error) {
      alert("Thêm task thất bại: " + error.message);
      return;
    }

    setTitle("");
    setDescription("");
    setPriority("Medium");
    await fetchTasks();
  }

  async function updateTaskStatus(taskId: string, newStatus: TaskStatus) {
    const { error } = await supabase
      .from("tasks")
      .update({ status: newStatus })
      .eq("id", taskId);

    if (error) {
      alert("Cập nhật trạng thái thất bại: " + error.message);
      return;
    }

    await fetchTasks();
  }

  async function deleteTask(taskId: string) {
    const ok = window.confirm("Bạn có chắc muốn xóa task này không?");
    if (!ok) return;

    const { error } = await supabase.from("tasks").delete().eq("id", taskId);

    if (error) {
      alert("Xóa task thất bại: " + error.message);
      return;
    }

    await fetchTasks();
  }

  async function signOut() {
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesSearch =
        task.title.toLowerCase().includes(search.toLowerCase()) ||
        (task.description || "").toLowerCase().includes(search.toLowerCase());

      const matchesPriority =
        priorityFilter === "All" || task.priority === priorityFilter;

      return matchesSearch && matchesPriority;
    });
  }, [tasks, search, priorityFilter]);

  const todoTasks = filteredTasks.filter((task) => task.status === "todo");
  const doingTasks = filteredTasks.filter((task) => task.status === "doing");
  const doneTasks = filteredTasks.filter((task) => task.status === "done");

  function renderTaskCard(task: Task) {
    return (
      <div
        key={task.id}
        className="rounded-3xl bg-white p-5 shadow-sm border border-slate-100 hover:shadow-md transition"
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${PRIORITY_STYLES[task.priority]}`}
          >
            {getPriorityLabel(task.priority)}
          </span>

          <span className="text-xs text-slate-400">
            {formatDate(task.created_at)}
          </span>
        </div>

        <h3 className="text-lg font-bold text-slate-900 mb-2">{task.title}</h3>

        <p className="text-sm leading-6 text-slate-600 min-h-[48px]">
          {task.description || "Không có mô tả."}
        </p>

        <div className="mt-4 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            Trạng thái:{" "}
            <span className="font-medium text-slate-700">
              {STATUS_LABELS[task.status]}
            </span>
          </div>

          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">
            {getAvatarText(task.title)}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => void updateTaskStatus(task.id, getNextStatus(task.status))}
            className="rounded-xl bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            {getMoveLabel(task.status)}
          </button>

          <button
            onClick={() => void deleteTask(task.id)}
            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
          >
            Xóa
          </button>
        </div>
      </div>
    );
  }

  function renderColumn(status: TaskStatus, items: Task[]) {
    return (
      <section className="rounded-[28px] bg-slate-50/80 p-5 border border-slate-200">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold uppercase tracking-[0.18em] text-slate-700">
              {STATUS_LABELS[status]}
            </h2>
          </div>
          <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-blue-100 px-2 text-xs font-bold text-blue-700">
            {items.length}
          </span>
        </div>

        <div className="space-y-4">
          {items.length > 0 ? (
            items.map(renderTaskCard)
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-6 text-sm text-slate-400">
              Chưa có task
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4f6fb] text-slate-900">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[260px_1fr]">
        <aside className="border-r border-slate-200 bg-white/80 px-6 py-8">
          <div className="mb-8">
            <div className="text-3xl font-black tracking-tight text-blue-700">
              ArchitectFlow
            </div>
            <p className="mt-2 text-sm text-slate-500">Không gian làm việc chính</p>
          </div>

          <nav className="space-y-2">
            <div className="rounded-2xl bg-blue-50 px-4 py-3 font-semibold text-blue-700">
              Bảng điều khiển
            </div>
            <div className="rounded-2xl px-4 py-3 text-slate-600 hover:bg-slate-50">
              Thư mục dự án
            </div>
            <div className="rounded-2xl px-4 py-3 text-slate-600 hover:bg-slate-50">
              Nhóm đội
            </div>
            <div className="rounded-2xl px-4 py-3 text-slate-600 hover:bg-slate-50">
              Cài đặt
            </div>
          </nav>

          <div className="mt-10 rounded-[28px] bg-blue-700 p-5 text-white shadow-lg">
            <div className="text-sm opacity-90">Thêm nhanh</div>
            <div className="mt-2 text-2xl font-black">Tạo tác vụ mới</div>
            <p className="mt-2 text-sm text-blue-100">
              Quản lý công việc theo phong cách Kanban hiện đại.
            </p>
          </div>
        </aside>

        <div className="px-5 py-5 md:px-8 lg:px-10">
          <header className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex-1">
              <div className="relative max-w-xl">
                <input
                  type="text"
                  placeholder="Tìm kiếm nhiệm vụ..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-full border border-slate-200 bg-white px-5 py-3 text-sm outline-none placeholder:text-slate-400 focus:border-blue-400"
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <select
                value={priorityFilter}
                onChange={(e) =>
                  setPriorityFilter(e.target.value as "All" | TaskPriority)
                }
                className="rounded-full border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-400"
              >
                <option value="All">Bộ lọc ưu tiên</option>
                <option value="High">Ưu tiên cao</option>
                <option value="Medium">Trung bình</option>
                <option value="Low">Thấp</option>
              </select>

              <button
                onClick={() => void signOut()}
                className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-black"
              >
                Đăng xuất
              </button>
            </div>
          </header>

          <section className="mb-8 rounded-[30px] bg-white p-6 shadow-sm border border-slate-100">
            <div className="mb-5">
              <h1 className="text-4xl font-black tracking-tight text-slate-900">
                Luồng kiến trúc
              </h1>
              <p className="mt-2 text-slate-500">
                Kế hoạch và phát triển kỹ thuật theo mô hình Kanban.
              </p>
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.1fr_1.1fr_0.9fr_auto]">
              <input
                type="text"
                placeholder="Tên task"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="rounded-2xl border border-slate-200 px-4 py-4 outline-none placeholder:text-slate-400 focus:border-blue-400"
              />

              <input
                type="text"
                placeholder="Mô tả"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="rounded-2xl border border-slate-200 px-4 py-4 outline-none placeholder:text-slate-400 focus:border-blue-400"
              />

              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="rounded-2xl border border-slate-200 px-4 py-4 outline-none focus:border-blue-400"
              >
                <option value="High">Ưu tiên cao</option>
                <option value="Medium">Trung bình</option>
                <option value="Low">Thấp</option>
              </select>

              <button
                onClick={() => void addTask()}
                className="rounded-2xl bg-emerald-600 px-6 py-4 font-semibold text-white hover:bg-emerald-700"
              >
                Thêm task
              </button>
            </div>
          </section>

          {loading ? (
            <div className="rounded-3xl bg-white p-10 text-center text-slate-500 shadow-sm">
              Đang tải dữ liệu...
            </div>
          ) : (
            <section className="grid gap-5 xl:grid-cols-3">
              {renderColumn("todo", todoTasks)}
              {renderColumn("doing", doingTasks)}
              {renderColumn("done", doneTasks)}
            </section>
          )}
        </div>
      </div>
    </main>
  );
}