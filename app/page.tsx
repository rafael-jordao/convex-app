import TaskList from '@/components/TaskList';

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Gerenciador de Tarefas
          </h1>
          <p className="text-xl text-gray-600">
            Organize suas tarefas de forma simples e eficiente
          </p>
        </div>

        <TaskList />
      </div>
    </main>
  );
}
