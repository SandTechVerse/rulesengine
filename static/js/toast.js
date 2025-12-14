/**
 * Toast Notification Library
 * Usage: showToast('Message', 'success' | 'error' | 'info' | 'warning', duration_ms)
 */

/**
 * Toast Notification Library
 * Usage: showToast('Title', 'Message', 'success' | 'error' | 'warning' | 'info', duration_ms)
 */

function showToast(title, message, type = 'info', duration = 4000) {
    // If only message is passed (legacy support), shift arguments
    if (arguments.length === 2 || (arguments.length === 3 && typeof type === 'number')) {
        duration = type || 4000;
        type = message || 'info';
        message = title;
        title = type.charAt(0).toUpperCase() + type.slice(1);
    }

    const container = document.getElementById('toast-container');
    if (!container) return;

    // Design configuration based on type
    const config = {
        success: {
            border: 'border-emerald-500',
            bg: 'bg-white dark:bg-[#151c2b]',
            icon: 'check_circle',
            iconColor: 'text-emerald-500',
            titleColor: 'text-[#0d121b] dark:text-white',
            textColor: 'text-emerald-600 dark:text-emerald-400'
        },
        error: {
            border: 'border-red-500',
            bg: 'bg-white dark:bg-[#151c2b]',
            icon: 'cancel',
            iconColor: 'text-red-500',
            titleColor: 'text-[#0d121b] dark:text-white',
            textColor: 'text-red-600 dark:text-red-400'
        },
        warning: {
            border: 'border-amber-500',
            bg: 'bg-white dark:bg-[#151c2b]',
            icon: 'warning',
            iconColor: 'text-amber-500',
            titleColor: 'text-[#0d121b] dark:text-white',
            textColor: 'text-slate-500' // Matching the screenshot styling (slate for text)
        },
        info: {
            border: 'border-blue-500',
            bg: 'bg-white dark:bg-[#151c2b]',
            icon: 'info',
            iconColor: 'text-blue-500',
            titleColor: 'text-[#0d121b] dark:text-white',
            textColor: 'text-slate-500'
        }
    };

    const style = config[type] || config.info;

    const toast = document.createElement('div');
    toast.className = `max-w-sm w-full shadow-lg shadow-slate-200/50 dark:shadow-black/50 rounded-lg border-l-4 p-4 transform transition-all duration-300 translate-x-full opacity-0 ${style.bg} ${style.border}`;
    toast.style.minWidth = '300px';

    toast.innerHTML = `
        <div class="flex items-start gap-3">
            <span class="material-symbols-outlined ${style.iconColor} mt-0.5">${style.icon}</span>
            <div>
                <h4 class="text-sm font-bold ${style.titleColor}">${title}</h4>
                <p class="text-xs ${style.textColor} mt-1">${message}</p>
            </div>
            <button onclick="this.closest('div').parentElement.remove()" class="text-slate-400 hover:text-slate-600 ml-auto transition-colors">
                <span class="material-symbols-outlined text-[18px]">close</span>
            </button>
        </div>
    `;

    container.appendChild(toast);

    // Animate in
    requestAnimationFrame(() => {
        toast.classList.remove('translate-x-full', 'opacity-0');
    });

    // Auto dismiss
    setTimeout(() => {
        toast.classList.add('translate-x-full', 'opacity-0');
        setTimeout(() => toast.remove(), 300);
    }, duration);
}
