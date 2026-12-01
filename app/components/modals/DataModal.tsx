interface ModalProps {
  isOpen: boolean;
  onClose: () => void
  title: string;
  children: React.ReactNode;
}

export default function DataForm({ isOpen, onClose, title, children }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-xl shadow-2xl max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-gray-300 dark:border-slate-800 flex justify-between items-center">
          <h3 className="text-2xl font-bold text-slate-800 dark:text-white">{title}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-red-500 text-2xl">&times;</button>
        </div>
        <div className="p-6 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  )
}