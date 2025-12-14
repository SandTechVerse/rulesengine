document.addEventListener('DOMContentLoaded', () => {
    let currentPage = 1;
    let currentLimit = 10;

    // Attach Global Handlers
    window.changePage = (delta) => {
        currentPage += delta;
        fetchLogs();
    }

    window.fetchLogs = () => {
        const limitSelect = document.getElementById('limit-select');
        if (limitSelect) currentLimit = limitSelect.value;

        const searchInput = document.querySelector('input[placeholder="Search Log ID, keyword..."]');
        const query = searchInput ? searchInput.value : '';

        // TODO: Get status filter if implemented

        const url = `/api/v1/logs/?page=${currentPage}&limit=${currentLimit}&search=${encodeURIComponent(query)}`;

        fetch(url)
            .then(res => res.json())
            .then(data => {
                renderLogs(data.logs);
                updatePagination(data);
            })
            .catch(err => console.error('Error fetching logs:', err));
    }

    // Initial Load
    fetchLogs();

    // Debounce Search
    const searchInput = document.querySelector('input[placeholder="Search Log ID, keyword..."]');
    if (searchInput) {
        let timeout = null;
        searchInput.addEventListener('input', () => {
            clearTimeout(timeout);
            timeout = setTimeout(() => {
                currentPage = 1; // Reset to page 1 on search
                fetchLogs();
            }, 300);
        });
    }

    // Filter Buttons (Mock implementation for now)
    const filterButtons = document.querySelectorAll('.group.flex.items-center.gap-2');
    filterButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Logic to handle dropdowns would go here
            console.log('Filter clicked', btn);
        });
    });
});

function renderLogs(logs) {
    const tbody = document.getElementById('logs-table-body');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (logs.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center py-6 text-slate-500">No logs found</td></tr>`;
        return;
    }

    logs.forEach(log => {
        const tr = document.createElement('tr');
        const isFail = log.status === 'Failed';
        const isSuccess = log.status === 'Success';

        // Base classes
        let classes = "group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer";
        if (isFail) classes += " bg-red-50/30 dark:bg-red-900/10";
        tr.className = classes;

        // Status Badge Logic
        let statusBadge = '';
        if (isSuccess) {
            statusBadge = `
                <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800">
                    <span class="material-symbols-outlined text-[14px] filled">check_circle</span> PASS
                </span>`;
        } else if (isFail) {
            statusBadge = `
                <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800">
                    <span class="material-symbols-outlined text-[14px] filled">error</span> FAIL
                </span>`;
        } else {
            statusBadge = `
                <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50">
                     <span class="material-symbols-outlined text-[14px]">help</span> ${log.status}
                </span>`;
        }

        // Date formatting
        const date = new Date(log.timestamp);
        const formattedDate = date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });

        tr.innerHTML = `
            <td class="px-6 py-4 text-center">
                <input class="rounded border-slate-300 text-primary focus:ring-primary/20 h-4 w-4" type="checkbox" />
            </td>
            <td class="px-6 py-4 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                ${formattedDate}
            </td>
            <td class="px-6 py-4">
                <span class="font-mono font-medium text-primary hover:underline">ID-${log.id}</span>
                <div class="text-xs text-slate-400 mt-0.5">${log.rule_path || 'Unknown Rule'}</div>
            </td>
            <td class="px-6 py-4">
                 <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-600">
                    <span class="material-symbols-outlined text-[14px]">api</span>
                    ${log.triggered_by}
                </span>
            </td>
            <td class="px-6 py-4 font-mono text-slate-600 dark:text-slate-400">${log.latency_ms}ms</td>
            <td class="px-6 py-4">${statusBadge}</td>
            <td class="px-6 py-4 text-right">
                <button onclick="openDrawer(${log.id})" class="text-primary font-medium text-xs hover:bg-primary/10 px-3 py-1.5 rounded-md transition-colors">
                    View Details
                </button>
            </td>
        `;

        tbody.appendChild(tr);
    });
}

function updatePagination(data) {
    const info = document.getElementById('pagination-info');
    const prevBtn = document.getElementById('prev-page');
    const nextBtn = document.getElementById('next-page');

    if (info) {
        const start = (data.current_page - 1) * 10 + 1; // Approx logic, can adjust if perPage varies
        const end = Math.min(start + data.logs.length - 1, data.total);
        info.innerHTML = `Showing <span class="font-semibold text-slate-900 dark:text-slate-100">${start}-${end}</span> of <span class="font-semibold text-slate-900 dark:text-slate-100">${data.total}</span> results`;
    }

    if (prevBtn) prevBtn.disabled = data.current_page <= 1;
    if (nextBtn) nextBtn.disabled = data.current_page >= data.pages;
}

// Global Drawer Function
window.openDrawer = (id) => {
    fetch(`/api/v1/logs/${id}`)
        .then(res => res.json())
        .then(log => {
            const drawer = document.querySelector('aside');
            if (!drawer) return;

            // 1. Populate Header
            const headerStatus = drawer.querySelector('.border-b span:first-child');
            const headerDuration = drawer.querySelector('.border-b .font-mono');
            const headerTitle = drawer.querySelector('.border-b h3');
            const headerSubtitle = drawer.querySelector('.border-b p');

            if (headerStatus) {
                headerStatus.textContent = log.status.toUpperCase();
                headerStatus.className = `inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${log.status === 'Success'
                    ? 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800'
                    : log.status === 'Failed'
                        ? 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800'
                        : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800'
                    }`;
            }
            if (headerDuration) headerDuration.textContent = `${log.latency_ms}ms`;
            if (headerTitle) headerTitle.textContent = `Log #${log.id}`;
            if (headerSubtitle) headerSubtitle.textContent = `${log.rule_path || 'Unknown Rule'} Execution`;

            // 2. Error Box (Show/Hide)
            const errorBox = drawer.querySelector('.bg-red-50');
            if (errorBox) {
                if (log.status === 'Failed' && log.error_details) {
                    errorBox.classList.remove('hidden');
                    const errorTitle = errorBox.querySelector('h4');
                    const errorMsg = errorBox.querySelector('p');
                    if (errorTitle) errorTitle.textContent = 'Execution Failed';
                    if (errorMsg) errorMsg.textContent = log.error_details;
                } else {
                    errorBox.classList.add('hidden');
                }
            }

            // 3. Payload
            const payloadPre = drawer.querySelector('pre');
            if (payloadPre) {
                try {
                    // Try to parse if it's a string, otherwise just pretty print
                    let payloadObj = log.request_payload;
                    if (typeof payloadObj === 'string') {
                        // Replace single quotes with double quotes for valid JSON parsing if needed, 
                        // but be careful. Better to trust the server sends valid JSON string or Dict
                        try { payloadObj = JSON.parse(payloadObj.replace(/'/g, '"')); } catch (e) { }
                    }
                    payloadPre.textContent = JSON.stringify(payloadObj, null, 2);
                } catch (e) {
                    payloadPre.textContent = log.request_payload;
                }
            }

            // 4. Execution Trace
            const traceContainer = drawer.querySelector('.border-l-2');
            if (traceContainer) {
                traceContainer.innerHTML = ''; // Clear existing

                let steps = [];
                try {
                    steps = log.execution_trace ? JSON.parse(log.execution_trace) : [];
                    if (!Array.isArray(steps)) steps = [];
                } catch (e) {
                    steps = []; // Fallback
                }

                if (steps.length === 0) {
                    // Add a default start step if none exists
                    steps.push({ name: 'Start', status: 'Passed', duration: '0ms' });
                }

                steps.forEach(step => {
                    const isStepFail = step.status === 'Failed';
                    const colorClass = isStepFail ? 'red' : 'green';

                    const stepHtml = `
                    <div class="relative">
                        <div class="absolute -left-[21px] top-0 bg-${colorClass}-500 rounded-full h-3 w-3 ring-4 ring-white dark:ring-[#1a202c]"></div>
                        <p class="text-xs font-semibold text-slate-800 dark:text-slate-200">${step.name}</p>
                        <p class="text-[10px] text-slate-400 mt-0.5">${step.duration || '0ms'} - ${step.status}</p>
                    </div>`;
                    traceContainer.insertAdjacentHTML('beforeend', stepHtml);
                });
            }

            // 5. Metadata
            const metadataGrid = drawer.querySelector('.grid.grid-cols-2');
            if (metadataGrid) {
                const nodeVal = metadataGrid.querySelector('div:first-child p:last-child');
                const traceVal = metadataGrid.querySelector('div:last-child p:last-child');
                if (nodeVal) nodeVal.textContent = log.server_node || 'N/A';
                if (traceVal) traceVal.textContent = log.trace_id || 'N/A';
            }

            drawer.classList.remove('hidden');
            const mainContent = document.getElementById('logs-main-content');
            if (mainContent) mainContent.classList.add('mr-[450px]');
        })
        .catch(err => console.error('Error fetching details:', err));
}

// Close Drawer
const closeBtn = document.querySelector('aside button');
if (closeBtn) {
    closeBtn.addEventListener('click', () => {
        document.querySelector('aside').classList.add('hidden');
        const mainContent = document.getElementById('logs-main-content');
        if (mainContent) mainContent.classList.remove('mr-[450px]');
    });
}
