interface WarningModalProps {
  isOpen: boolean;
  message: string;
  onClose: () => void;
  title?: string;
}

export default function WarningModal({ isOpen, message, onClose, title = "No se puede eliminar" }: WarningModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-xl shadow-2xl p-6 border border-amber-200 dark:border-amber-500/40">
        <div className="flex items-start gap-3">
          <div className="mt-1 h-10 w-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold">!</div>
          <div className="flex-1">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">{title}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-200 mb-4">{message}</p>
            <div className="flex justify-end">
              <button onClick={onClose} className="px-4 py-2 rounded-md bg-amber-500 text-white font-semibold hover:bg-amber-600">Entendido</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
