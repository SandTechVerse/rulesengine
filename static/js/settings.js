document.addEventListener('DOMContentLoaded', () => {
    loadSettings();
    document.getElementById('save-settings-btn').addEventListener('click', saveSettings);
});

async function loadSettings() {
    try {
        const response = await fetch('/api/v1/settings/');
        const result = await response.json();

        if (result.status === 'success') {
            const data = result.data;

            // Email Config
            document.getElementById('email-enabled').checked = data.email_config.enabled;
            document.getElementById('email-recipients').value = data.email_config.recipients || '';
            document.getElementById('email-frequency').value = data.email_config.frequency || 'Real-time';

            // Webhook Config
            document.getElementById('webhook-enabled').checked = data.webhook_config.enabled;
            document.getElementById('webhook-url').value = data.webhook_config.url || '';

            // In-App Config
            document.getElementById('in-app-enabled').checked = data.in_app_config.enabled;

            // Triggers
            renderTriggers(data.event_triggers);
        }
    } catch (error) {
        console.error('Error loading settings:', error);
    }
}

function renderTriggers(triggers) {
    const tbody = document.getElementById('triggers-body');
    tbody.innerHTML = '';

    triggers.forEach((trigger, index) => {
        const tr = document.createElement('tr');
        tr.className = 'bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700/50';

        let severityClass = '';
        if (trigger.severity === 'Critical') severityClass = 'bg-red-50 text-red-700 ring-red-600/10 dark:bg-red-400/10 dark:text-red-400 dark:ring-red-400/20';
        else if (trigger.severity === 'Warning') severityClass = 'bg-yellow-50 text-yellow-800 ring-yellow-600/20 dark:bg-yellow-400/10 dark:text-yellow-500 dark:ring-yellow-400/20';
        else if (trigger.severity === 'High') severityClass = 'bg-orange-50 text-orange-700 ring-orange-600/10 dark:bg-orange-400/10 dark:text-orange-400 dark:ring-orange-400/20';
        else severityClass = 'bg-green-50 text-green-700 ring-green-600/20 dark:bg-green-400/10 dark:text-green-400 dark:ring-green-400/20';

        tr.innerHTML = `
            <td class="px-4 py-3 font-medium text-slate-900 dark:text-white">${trigger.type}</td>
            <td class="px-4 py-3">
                <span class="inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${severityClass}">${trigger.severity}</span>
            </td>
            <td class="px-4 py-3"><input type="checkbox" data-idx="${index}" data-field="email" ${trigger.email ? 'checked' : ''} class="rounded border-gray-300 text-primary focus:ring-primary dark:border-gray-600 dark:bg-gray-700" /></td>
            <td class="px-4 py-3"><input type="checkbox" data-idx="${index}" data-field="webhook" ${trigger.webhook ? 'checked' : ''} class="rounded border-gray-300 text-primary focus:ring-primary dark:border-gray-600 dark:bg-gray-700" /></td>
            <td class="px-4 py-3"><input type="checkbox" data-idx="${index}" data-field="in_app" ${trigger.in_app ? 'checked' : ''} class="rounded border-gray-300 text-primary focus:ring-primary dark:border-gray-600 dark:bg-gray-700" /></td>
        `;
        tbody.appendChild(tr);
    });
}

async function saveSettings() {
    // Gather Data
    const emailConfig = {
        enabled: document.getElementById('email-enabled').checked,
        recipients: document.getElementById('email-recipients').value,
        frequency: document.getElementById('email-frequency').value
    };

    const webhookConfig = {
        enabled: document.getElementById('webhook-enabled').checked,
        url: document.getElementById('webhook-url').value
    };

    const inAppConfig = {
        enabled: document.getElementById('in-app-enabled').checked
    };

    // Gather Triggers
    const triggers = [];
    const rows = document.querySelectorAll('#triggers-body tr');
    rows.forEach(row => {
        const type = row.querySelector('td:nth-child(1)').innerText;
        const severity = row.querySelector('td:nth-child(2) span').innerText;
        const email = row.querySelector('input[data-field="email"]').checked;
        const webhook = row.querySelector('input[data-field="webhook"]').checked;
        const inApp = row.querySelector('input[data-field="in_app"]').checked;

        triggers.push({ type, severity, email, webhook, in_app: inApp });
    });

    const payload = {
        email_config: emailConfig,
        webhook_config: webhookConfig,
        in_app_config: inAppConfig,
        event_triggers: triggers
    };

    try {
        const response = await fetch('/api/v1/settings/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await response.json();

        if (result.status === 'success') {
            alert('Settings saved successfully!');
        } else {
            alert('Failed to save settings: ' + result.message);
        }
    } catch (error) {
        console.error('Error saving settings:', error);
        alert('An error occurred while saving.');
    }
}
