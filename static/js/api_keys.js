let allKeys = [];
let selectedKeyId = null;

document.addEventListener('DOMContentLoaded', () => {
    loadApiKeys();
    document.getElementById('generate-key-btn').addEventListener('click', generateKey);
    document.getElementById('config-rate-limit').addEventListener('input', (e) => {
        document.getElementById('config-rate-display').innerText = e.target.value;
    });
    document.getElementById('save-btn').addEventListener('click', saveKeyChanges);
    document.getElementById('revoke-btn').addEventListener('click', revokeKey);
    document.getElementById('generate-jwt-btn').addEventListener('click', generateJwtTokens);
    document.getElementById('copy-access-token-btn').addEventListener('click', () => copyToken('access'));
    document.getElementById('copy-refresh-token-btn').addEventListener('click', () => copyToken('refresh'));
});

async function loadApiKeys() {
    try {
        const response = await fetch('/api/v1/api_keys/');
        const result = await response.json();

        if (result.status === 'success') {
            allKeys = result.data.keys;
            renderKeys(allKeys);
            updateStats(result.data.stats);
        }
    } catch (error) {
        console.error('Error loading keys:', error);
    }
}

function updateStats(stats) {
    // Update Active Keys
    document.getElementById('stat-active-keys').innerText = stats.active_keys;

    // Update Total API Calls (24h)
    document.getElementById('stat-api-calls').innerText = stats.total_api_calls_24h.toLocaleString();

    // Update Throttled Requests
    if (stats.total_api_calls_24h > 0) {
        const percentage = ((stats.throttled_requests / stats.total_api_calls_24h) * 100).toFixed(2);
        document.getElementById('stat-throttled').innerText = percentage + '%';
    } else {
        document.getElementById('stat-throttled').innerText = '0%';
    }
}

function renderKeys(keys) {
    const tbody = document.getElementById('api-keys-table-body');
    tbody.innerHTML = '';

    keys.forEach(key => {
        const tr = document.createElement('tr');
        tr.className = `hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors group cursor-pointer ${selectedKeyId === key.id ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''}`;
        tr.onclick = () => selectKey(key.id);

        let statusBadge = key.status === 'Active'
            ? '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-400">Active</span>'
            : '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300">Revoked</span>';

        const truncatedName = key.name.length > 20 ? key.name.substring(0, 20) + '...' : key.name;

        tr.innerHTML = `
            <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex flex-col">
                    <span class="text-sm font-semibold text-text-main dark:text-white ${key.status === 'Revoked' ? 'line-through text-text-secondary' : ''}" title="${key.name}">${truncatedName}</span>
                    <span class="text-xs text-text-secondary dark:text-gray-500 font-mono">${key.key_prefix}</span>
                </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">${statusBadge}</td>
            <td class="px-6 py-4 whitespace-nowrap">
                <span class="text-sm text-text-secondary dark:text-gray-300">${key.role}</span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <span class="text-sm text-text-secondary dark:text-gray-400">${key.created_at}</span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <span class="text-sm text-text-secondary dark:text-gray-400">${key.last_used_at}</span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-right">
                <button class="text-text-secondary hover:text-primary dark:text-gray-400 dark:hover:text-white transition-colors">
                    <span class="material-symbols-outlined text-[20px]">edit</span>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function selectKey(id) {
    selectedKeyId = id;
    renderKeys(allKeys); // Re-render to highlight

    const key = allKeys.find(k => k.id === id);
    if (!key) return;

    document.getElementById('config-panel').classList.remove('hidden');

    // Populate Form
    document.getElementById('config-key-id').value = key.id;
    document.getElementById('config-key-prefix').innerText = key.key_prefix;
    document.getElementById('config-name').value = key.name;
    document.getElementById('config-secret').value = key.secret_key;
    document.getElementById('config-role').value = key.role;
    document.getElementById('config-rate-limit').value = key.rate_limit;
    document.getElementById('config-rate-display').innerText = key.rate_limit;
    document.getElementById('config-burst-limit').value = key.burst_limit;

    // Permissions
    document.querySelectorAll('input[name="permissions"]').forEach(cb => {
        cb.checked = key.permissions.includes(cb.value);
    });

    // Revoke Button
    const revokeBtn = document.getElementById('revoke-btn');
    if (key.status === 'Revoked') {
        revokeBtn.disabled = true;
        revokeBtn.classList.add('opacity-50', 'cursor-not-allowed');
    } else {
        revokeBtn.disabled = false;
        revokeBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    }
}

async function generateKey() {
    try {
        const response = await fetch('/api/v1/api_keys/', { method: 'POST' });
        const result = await response.json();
        if (result.status === 'success') {
            loadApiKeys();
        }
    } catch (error) {
        console.error('Error creating key:', error);
    }
}

async function saveKeyChanges() {
    if (!selectedKeyId) return;

    const name = document.getElementById('config-name').value;
    const role = document.getElementById('config-role').value;
    const rateLimit = document.getElementById('config-rate-limit').value;
    const burstLimit = document.getElementById('config-burst-limit').value;

    const permissions = [];
    document.querySelectorAll('input[name="permissions"]:checked').forEach(cb => permissions.push(cb.value));

    try {
        const response = await fetch(`/api/v1/api_keys/${selectedKeyId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name, role, rate_limit: rateLimit, burst_limit: burstLimit, permissions
            })
        });
        const result = await response.json();
        if (result.status === 'success') {
            loadApiKeys();
            showToast('Key updated successfully', 'success');
        } else {
            showToast('Error updating key', 'error');
        }
    } catch (error) {
        console.error('Error updating key:', error);
        showToast('System Error: Could not update key', 'error');
    }
}

async function revokeKey() {
    if (!selectedKeyId || !confirm('Are you sure you want to revoke this API key? This action cannot be undone.')) return;

    try {
        const response = await fetch(`/api/v1/api_keys/${selectedKeyId}/revoke`, { method: 'POST' });
        const result = await response.json();
        if (result.status === 'success') {
            loadApiKeys();
        }
    } catch (error) {
        console.error('Error revoking key:', error);
    }
}

async function generateJwtTokens() {
    if (!selectedKeyId) {
        showToast('Please select an API key first', 'error');
        return;
    }

    const key = allKeys.find(k => k.id === selectedKeyId);
    if (!key || key.status === 'Revoked') {
        showToast('Cannot generate tokens for revoked key', 'error');
        return;
    }

    const generateBtn = document.getElementById('generate-jwt-btn');
    const originalText = generateBtn.innerHTML;
    generateBtn.disabled = true;
    generateBtn.innerHTML = '<span class="material-symbols-outlined text-[18px] animate-spin">progress_activity</span> Generating...';

    try {
        const response = await fetch('/api/v1/auth/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ api_key: key.secret_key })
        });

        const result = await response.json();

        if (response.ok && result.access_token && result.refresh_token) {
            const accessTokenField = document.getElementById('config-access-token');
            const refreshTokenField = document.getElementById('config-refresh-token');
            const copyAccessBtn = document.getElementById('copy-access-token-btn');
            const copyRefreshBtn = document.getElementById('copy-refresh-token-btn');

            accessTokenField.value = result.access_token;
            refreshTokenField.value = result.refresh_token;
            copyAccessBtn.disabled = false;
            copyRefreshBtn.disabled = false;

            showToast(`JWT Tokens generated! Access: ${result.expires_in / 60} min, Refresh: ${result.refresh_expires_in / 86400} days`, 'success');
        } else {
            showToast(result.error || 'Failed to generate tokens', 'error');
        }
    } catch (error) {
        console.error('Error generating JWT:', error);
        showToast('System Error: Could not generate tokens', 'error');
    } finally {
        generateBtn.disabled = false;
        generateBtn.innerHTML = originalText;
    }
}

function copyToken(type) {
    const fieldId = type === 'access' ? 'config-access-token' : 'config-refresh-token';
    const tokenField = document.getElementById(fieldId);

    if (!tokenField.value) {
        showToast('No token to copy', 'error');
        return;
    }

    tokenField.select();
    document.execCommand('copy');
    showToast(`${type === 'access' ? 'Access' : 'Refresh'} Token copied to clipboard!`, 'success');
}
