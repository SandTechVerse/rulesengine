document.addEventListener('DOMContentLoaded', () => {
    loadAccessData();
    document.getElementById('save-config-btn').addEventListener('click', saveConfig);
});

async function loadAccessData() {
    try {
        const response = await fetch('/api/v1/access/');
        const result = await response.json();

        if (result.status === 'success') {
            const data = result.data;
            renderStats(data.stats);
            renderUsers(data.users);
            renderConfig(data.config);
            renderLogs(data.logs);
        }
    } catch (error) {
        console.error('Error loading access data:', error);
    }
}

function renderStats(stats) {
    document.getElementById('stat-total-users').innerText = stats.total_users;
    document.getElementById('stat-admins').innerText = stats.admins;
    document.getElementById('stat-mfa').innerText = stats.mfa_enrolled;
    document.getElementById('stat-invites').innerText = stats.pending_invites;
}

function renderUsers(users) {
    const tbody = document.getElementById('user-table-body');
    tbody.innerHTML = '';

    users.forEach(user => {
        let roleBadge = '';
        if (user.role === 'Admin') roleBadge = 'bg-purple-50 text-purple-700 ring-purple-700/10 dark:bg-purple-400/10 dark:text-purple-400 dark:ring-purple-400/30';
        else if (user.role === 'Editor') roleBadge = 'bg-blue-50 text-blue-700 ring-blue-700/10 dark:bg-blue-400/10 dark:text-blue-400 dark:ring-blue-400/30';
        else roleBadge = 'bg-slate-50 text-slate-600 ring-slate-500/10 dark:bg-slate-400/10 dark:text-slate-400 dark:ring-slate-400/20';

        let mfaBadge = '';
        let mfaIcon = 'check_circle';
        let mfaColor = 'rounded-full px-2 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20';

        if (user.mfa_status === 'Enforced') { mfaIcon = 'verified_user'; }
        else if (user.mfa_status === 'Disabled') {
            mfaIcon = 'remove_circle_outline';
            mfaColor = 'rounded-full px-2 py-1 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800';
        }

        const tr = document.createElement('tr');
        tr.className = 'group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors';
        tr.innerHTML = `
            <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center gap-3">
                    <div class="h-9 w-9 rounded-full ${user.color_class} dark:text-white flex items-center justify-center text-xs font-bold">
                        ${user.initials}
                    </div>
                    <div>
                        <p class="font-medium text-slate-900 dark:text-white">${user.name}</p>
                        <p class="text-xs text-slate-400">${user.email}</p>
                    </div>
                </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <span class="inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${roleBadge}">${user.role}</span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <span class="inline-flex items-center gap-1.5 ${mfaColor}">
                    <span class="material-symbols-outlined text-sm filled">${mfaIcon}</span>
                    ${user.mfa_status}
                </span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <span class="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300">
                   ${user.mfa_method !== '-' ? '<span class="material-symbols-outlined text-[18px]">smartphone</span>' : ''}
                   ${user.mfa_method}
                </span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-right">
                <button class="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-primary transition-all">
                    <span class="material-symbols-outlined text-[20px]">settings</span>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function renderConfig(config) {
    // Policy
    const policyRadios = document.getElementsByName('mfa_policy');
    for (const radio of policyRadios) {
        if (radio.value === config.mfa_policy) radio.checked = true;
    }

    // Allowed Methods
    const methods = config.allowed_methods;
    const methodCheckboxes = document.getElementsByName('mfa_methods');
    for (const cb of methodCheckboxes) {
        cb.checked = methods.includes(cb.value);
    }
}

function renderLogs(logs) {
    const container = document.getElementById('audit-log-container');
    container.innerHTML = '';

    logs.forEach(log => {
        const div = document.createElement('div');
        div.className = 'relative';
        div.innerHTML = `
            <span class="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ${log.icon_color.replace('bg-', 'bg-').replace('text-', '')} ring-4 ring-white dark:ring-slate-800"></span>
            <p class="text-sm font-medium text-slate-900 dark:text-white">${log.action}</p>
            <p class="text-xs text-slate-500">${log.details}</p>
            <p class="text-[10px] text-slate-400 mt-1">${log.time_ago}</p>
        `;
        container.appendChild(div);
    });
}

async function saveConfig() {
    const policy = document.querySelector('input[name="mfa_policy"]:checked').value;
    const methods = [];
    document.querySelectorAll('input[name="mfa_methods"]:checked').forEach(cb => methods.push(cb.value));

    try {
        const response = await fetch('/api/v1/access/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mfa_policy: policy, allowed_methods: methods })
        });
        const result = await response.json();
        if (result.status === 'success') {
            showToast('Access Configuration Saved!', 'success');
        } else {
            showToast('Error saving configuration.', 'error');
        }
    } catch (error) {
        console.error('Error saving config:', error);
        showToast('System Error: Could not save configuration.', 'error');
    }
}
