document.addEventListener('DOMContentLoaded', async () => {
    // Check if ruleId is in URL query parameters
    const urlParams = new URLSearchParams(window.location.search);
    const ruleId = urlParams.get('ruleId');

    // Load sidebar and wait for it to complete
    await loadSidebar();

    // Initialize JSON editor content
    updateContextEditor({});

    // If ruleId is provided, select it after sidebar is loaded
    if (ruleId) {
        selectRuleById(parseInt(ruleId));
    }
});

let currentRuleId = null;
let currentContextData = {}; // Store raw data for execution

async function loadSidebar() {
    try {
        const response = await fetch('/api/v1/rules/tree');
        const groups = await response.json();
        const treeContainer = document.getElementById('rules-tree-container');
        treeContainer.innerHTML = ''; // Clear loading state

        if (groups.length === 0) {
            treeContainer.innerHTML = '<div class="text-center text-slate-400 text-sm py-4">No rules found.</div>';
            return;
        }

        groups.forEach(group => {
            treeContainer.appendChild(renderGroup(group));
        });

        // Return to signal completion
        return true;
    } catch (error) {
        console.error('Error loading sidebar:', error);
        document.getElementById('rules-tree-container').innerHTML =
            '<div class="flex items-center justify-center h-20 text-red-400 text-sm">Failed to load rules.</div>';
    }
}

function renderGroup(group) {
    const groupDiv = document.createElement('div');
    groupDiv.className = 'ml-2';

    // Group Header
    const header = document.createElement('div');
    header.className = 'group flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer relative select-none';
    header.onclick = (e) => toggleGroup(e, groupDiv);

    // Header Content
    header.innerHTML = `
        <button class="p-0.5 rounded hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-400">
            <span class="material-symbols-outlined text-[20px] transition-transform duration-200">expand_more</span>
        </button>
        <span class="material-symbols-outlined text-amber-500 text-[20px]">folder_open</span>
        <span class="text-sm font-medium text-[#0d121b] dark:text-white truncate">${group.name}</span>
    `;

    groupDiv.appendChild(header);

    // Children Container
    const childrenDiv = document.createElement('div');
    childrenDiv.className = 'ml-4 pl-2 border-l border-slate-200 dark:border-slate-700 transition-all duration-300 overflow-hidden';

    // Subgroups
    if (group.subgroups) {
        group.subgroups.forEach(subgroup => {
            childrenDiv.appendChild(renderGroup(subgroup));
        });
    }

    // Rules
    if (group.rules) {
        group.rules.forEach(rule => {
            childrenDiv.appendChild(renderRuleItem(rule));
        });
    }

    groupDiv.appendChild(childrenDiv);
    return groupDiv;
}

function toggleGroup(event, groupDiv) {
    // Prevent bubbling if clicking buttons inside (though currently no action buttons in test mode)
    if (event.target.closest('button') && !event.target.closest('button').querySelector('.material-symbols-outlined')) return;

    const childrenContainer = groupDiv.lastElementChild;
    const arrowIcon = groupDiv.firstElementChild.querySelector('.material-symbols-outlined');

    if (childrenContainer.style.display === 'none') {
        childrenContainer.style.display = 'block';
        arrowIcon.style.transform = 'rotate(0deg)';
    } else {
        childrenContainer.style.display = 'none';
        arrowIcon.style.transform = 'rotate(-90deg)';
    }
    event.stopPropagation();
}

function renderRuleItem(rule) {
    const div = document.createElement('div');
    div.id = `rule-item-${rule.id}`;
    div.className = `group flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer rule-item`;
    div.onclick = () => loadRule(rule.id);

    const iconName = rule.category === 'expression' ? 'code' : 'description';
    // Removed specific amber color to match rules.js standard styling
    // rules.js uses: ${currentRuleId === rule.id ? 'text-primary' : 'text-slate-400'}
    // In test.js selection is handled via classList manipulation in loadRule, 
    // so we default to slate-400 and let loadRule update to primary.

    div.innerHTML = `
        <span class="material-symbols-outlined text-slate-400 text-[20px] ml-1.5 icon">${iconName}</span>
        <span class="text-sm text-[#0d121b] dark:text-white truncate flex-1 label">${rule.name}</span>
    `;
    return div;
}

async function loadRule(id) {
    // Update active state in sidebar
    if (currentRuleId) {
        const prev = document.getElementById(`rule-item-${currentRuleId}`);
        if (prev) {
            prev.classList.remove('bg-primary/10', 'border-l-4', 'border-primary');
            prev.querySelector('.icon').classList.replace('text-primary', 'text-slate-400');
            prev.querySelector('.label').classList.remove('font-medium', 'text-primary');
        }
    }

    currentRuleId = id;
    const curr = document.getElementById(`rule-item-${id}`);
    if (curr) {
        curr.classList.add('bg-primary/10', 'border-l-4', 'border-primary');
        curr.querySelector('.icon').classList.replace('text-slate-400', 'text-primary');
        curr.querySelector('.label').classList.add('font-medium', 'text-primary');
    }

    try {
        const [ruleResponse, schemaResponse, datasetsResponse] = await Promise.all([
            fetch(`/api/v1/rules/${id}`),
            fetch(`/api/v1/data-config/schema?rule_id=${id}`),
            fetch(`/api/v1/data-config/datasets?rule_id=${id}`) // Fetch for display if needed
        ]);

        const rule = await ruleResponse.json();
        const schema = await schemaResponse.json();
        // const datasets = await datasetsResponse.json(); // Not used in context editor yet, but good to have

        renderRuleDetails(rule);
        generateContextVariables(rule, schema);

        // Populate Logic Tab
        const logicView = document.getElementById('logic-viewer-content');
        if (logicView) {
            if (rule.category === 'expression' && rule.conditions && rule.conditions.script) {
                logicView.innerText = rule.conditions.script;
            } else if (rule.conditions) {
                logicView.innerText = JSON.stringify(rule.conditions, null, 2);
            } else {
                logicView.innerText = '// No logic defined';
            }
        }

        resetExecutionResults();

    } catch (error) {
        console.error('Error loading rule details:', error);
    }
}

function selectRuleById(ruleId) {
    // Find the rule item in the sidebar
    const ruleItem = document.getElementById(`rule-item-${ruleId}`);

    if (ruleItem) {
        // Find all parent group containers and expand them
        let currentElement = ruleItem.parentElement;

        while (currentElement) {
            // Check if this is a group children container (has class ml-4)
            if (currentElement.classList && currentElement.classList.contains('ml-4')) {
                // This is a children container, make it visible
                currentElement.style.display = 'block';

                // Find the header (previous sibling) and rotate its arrow
                const header = currentElement.previousElementSibling;
                if (header) {
                    const arrowIcon = header.querySelector('.material-symbols-outlined');
                    if (arrowIcon) {
                        arrowIcon.style.transform = 'rotate(0deg)';
                    }
                }
            }

            currentElement = currentElement.parentElement;
        }

        // Trigger the rule selection
        loadRule(ruleId);
    } else {
        console.warn(`Rule with ID ${ruleId} not found in sidebar`);
    }
}

function renderRuleDetails(rule) {
    // Update Header
    const container = document.querySelector('main');
    container.querySelector('h2').innerText = rule.name;
    const descEl = container.querySelector('p');
    if (descEl) descEl.innerText = rule.description || 'No description provided.';

    // Update ID badge
    // Try finding the ID badge container we know exists in the header
    // It usually has ID: ... text. 
    // In test.html structure is: <span class="... px-2 py-0.5 ...">v1.4.2</span>
    // We might not have a dedicated ID span in test.html header, but let's try to append or find one.
    // Actually, looking at test.html lines 41-45, there isn't a dedicated ID badge like in rules.html.
    // Let's just update the version badge for now or ignore.
}

function generateContextVariables(rule, schemaParams) {
    const context = {};

    // 1. Priority: Schema Parameters
    if (schemaParams && schemaParams.length > 0) {
        schemaParams.forEach(param => {
            let val = param.default_value;

            // Type conversion & Structure Parsing
            if (param.type === 'Integer') val = parseInt(val) || 0;
            else if (param.type === 'Decimal' || param.type === 'Float') val = parseFloat(val) || 0.0;
            else if (param.type === 'Boolean') val = (val === 'true' || val === true);
            else if ((param.type === 'Object' || param.type === 'Array') && param.structure) {
                try {
                    val = JSON.parse(param.structure);
                } catch (e) {
                    // Start Relaxed Parsing
                    try {
                        const relaxedJson = param.structure.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":').replace(/'/g, '"');
                        val = JSON.parse(relaxedJson);
                    } catch (e2) {
                        console.warn('Failed to parse structure for context', param.name, e2);
                        val = {}; // Default to empty object on failure
                    }
                }
            }

            context[param.name] = val;
        });
    }
    // 2. Fallback: Naive Condition Extraction (only if no schema)
    else {
        const conditions = rule.conditions || { all: [] };

        // Helper to set nested value
        const setNested = (obj, path, value) => {
            const keys = path.split('.');
            let current = obj;
            for (let i = 0; i < keys.length - 1; i++) {
                const key = keys[i];
                if (!current[key]) current[key] = {};
                current = current[key];
            }
            current[keys[keys.length - 1]] = value;
        };

        const conditionList = Array.isArray(conditions) ? conditions : (conditions.all || conditions.any || []);

        conditionList.forEach(cond => {
            if (cond.fact) {
                let dummyVal = "sample_value";
                if (cond.operator === 'equal') dummyVal = cond.value;
                else if (cond.operator === 'in' && Array.isArray(cond.value) && cond.value.length > 0) dummyVal = cond.value[0];
                else if (cond.fact.includes('price') || cond.fact.includes('total')) dummyVal = 100.00;
                else if (cond.fact.includes('count')) dummyVal = 5;

                setNested(context, cond.fact, dummyVal);
            }
        });

        // Add standard boilerplate context if empty
        if (Object.keys(context).length === 0) {
            context.user = { id: "usr_123", email: "test@example.com" };
        }
    }

    updateContextEditor(context);
}

function updateContextEditor(data) {
    currentContextData = data; // Keep sync
    const pre = document.getElementById('context-editor-content');
    if (pre) {
        const json = JSON.stringify(data, null, 2);
        pre.innerHTML = syntaxHighlight(json);
    }
}

function syntaxHighlight(json) {
    if (typeof json !== 'string') {
        json = JSON.stringify(json, undefined, 2);
    }
    json = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return json.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, function (match) {
        let cls = 'text-indigo-600 dark:text-indigo-400'; // number
        if (/^"/.test(match)) {
            if (/:$/.test(match)) {
                cls = 'text-purple-700 dark:text-purple-400'; // key
            } else {
                cls = 'text-green-600 dark:text-green-400'; // string
            }
        } else if (/true|false/.test(match)) {
            cls = 'text-blue-600 dark:text-blue-400 font-bold'; // boolean
        } else if (/null/.test(match)) {
            cls = 'text-slate-500 italic'; // null
        }
        return '<span class="' + cls + '">' + match + '</span>';
    });
}

function resetExecutionResults() {
    const container = document.getElementById('execution-results-container');
    if (container) {
        container.innerHTML = `
            <div class="flex items-center justify-center h-full text-slate-400 text-sm">
                Ready to run. Click "Run Test" to execute.
            </div>
        `;
    }
    const meta = document.getElementById('execution-meta');
    if (meta) meta.classList.add('opacity-0');
}

async function runTest() {
    if (!currentRuleId) {
        alert('Please select a rule first.');
        return;
    }

    // Show loading
    const container = document.getElementById('execution-results-container');
    container.innerHTML = `
        <div class="flex items-center justify-center h-full text-slate-400 text-sm">
            <span class="material-symbols-outlined animate-spin mr-2">progress_activity</span>
            Running test...
        </div>
    `;

    try {
        const response = await fetch(`/api/v1/rules/${currentRuleId}/test`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                context: currentContextData,
                triggered_by: 'Test Runner'
            })
        });

        const result = await response.json();
        renderExecutionResults(result);

    } catch (error) {
        console.error('Execution Failed', error);
        container.innerHTML = `<div class="text-red-500 p-4">Error: ${error.message}</div>`;
    }
}

function renderExecutionResults(data) {
    const container = document.getElementById('execution-results-container');
    const meta = document.getElementById('execution-meta');

    // Update Meta
    if (meta) {
        meta.classList.remove('opacity-0');
        // We could verify run ID if backend sent it, but we'll leave pending generic or hide it
    }

    const { result, logs, action, meta: metadata } = data;
    const isPass = result === true;

    let logsHtml = (logs || []).map((log, i) => {
        let message = '';
        let status = '';

        if (typeof log === 'string') {
            message = log;
            status = log.includes('PASS') || log.includes('Success') ? 'Passed' : (log.includes('FAIL') || log.includes('Failed') ? 'Failed' : 'INFO');
        } else {
            message = log.name || 'Unknown Step';
            status = log.status || 'INFO';
        }

        const isSuccess = status === 'Passed' || status === 'Success' || status === 'PASS';
        const isFail = status === 'Failed' || status === 'FAIL';

        const color = isSuccess ? 'text-green-600 dark:text-green-400' : (isFail ? 'text-red-600 dark:text-red-400' : 'text-slate-600 dark:text-slate-300');
        const badgeClass = isSuccess ? 'border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-900' : (isFail ? 'border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-900' : 'border-slate-200 bg-slate-50 dark:bg-slate-800 dark:border-slate-700');

        return `
            <div class="flex border-b border-border-light dark:border-border-dark last:border-0 hover:bg-slate-50 dark:hover:bg-white/5 font-mono text-xs">
                 <div class="w-12 p-2 text-slate-400 border-r border-border-light dark:border-border-dark flex-none">${i + 1}</div>
                 <div class="p-2 ${color} flex-1 break-all flex items-center justify-between">
                    <span>${message}</span>
                    <span class="opacity-70 text-[10px] uppercase border px-1 rounded ml-2 ${badgeClass} text-current">${status}</span>
                 </div>
            </div>
        `;
    }).join('');

    container.innerHTML = `
        <div class="mb-6 flex flex-wrap gap-4 items-start">
            <div class="flex flex-col gap-1 p-4 rounded-xl ${isPass ? 'bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800' : 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800'} border min-w-[200px]">
                <span class="text-xs font-bold ${isPass ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'} uppercase tracking-wider">Status</span>
                <div class="flex items-center gap-2">
                    <span class="material-symbols-outlined ${isPass ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'} text-[28px]">${isPass ? 'check_circle' : 'cancel'}</span>
                    <span class="text-2xl font-black ${isPass ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}">${isPass ? 'PASS' : 'FAIL'}</span>
                </div>
            </div>
            <div class="grid grid-cols-2 gap-4 flex-1">
                <div class="p-3 rounded-lg border border-border-light dark:border-border-dark bg-white dark:bg-white/5">
                    <span class="text-xs text-slate-500 dark:text-slate-400 block mb-1">Duration</span>
                    <span class="text-lg font-mono font-medium text-slate-800 dark:text-slate-200">${metadata?.duration_ms || 0}ms</span>
                </div>
                <div class="p-3 rounded-lg border border-border-light dark:border-border-dark bg-white dark:bg-white/5">
                    <span class="text-xs text-slate-500 dark:text-slate-400 block mb-1">Time</span>
                    <span class="text-xs font-mono font-medium text-slate-800 dark:text-slate-200 truncate" title="${metadata?.timestamp}">${metadata?.timestamp}</span>
                </div>
            </div>
        </div>

        <div class="space-y-4">
            ${action ? `
            <div>
                 <h4 class="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Generated Action</h4>
                 <div class="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800/50 rounded-lg p-3">
                     <pre class="text-xs font-mono text-indigo-800 dark:text-indigo-300 block whitespace-pre overflow-x-auto">${syntaxHighlight(JSON.stringify(action, null, 2))}</pre>
                 </div>
            </div>` : ''}
            
            <details class="group/logs bg-white dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-lg overflow-hidden" open>
                <summary class="flex items-center justify-between p-3 bg-slate-50 dark:bg-white/5 cursor-pointer select-none">
                    <span class="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
                        <span class="material-symbols-outlined text-slate-400 text-[20px]">list_alt</span>
                        Evaluation Trace Log
                    </span>
                    <span class="material-symbols-outlined text-slate-400 group-open/logs:rotate-180 transition-transform">expand_more</span>
                </summary>
                </summary>
                <div class="p-0">
                    ${logsHtml}
                </div>
            </details>
        </div>
    `;
}

window.switchTestTab = function (tab) {
    const contextContent = document.getElementById('test-tab-context');
    const logicContent = document.getElementById('test-tab-logic');
    const btnContext = document.getElementById('tab-btn-context');
    const btnLogic = document.getElementById('tab-btn-logic');

    if (tab === 'context') {
        contextContent.classList.remove('hidden');
        logicContent.classList.add('hidden');

        btnContext.classList.add('text-primary', 'border-primary', 'font-semibold');
        btnContext.classList.remove('text-slate-500', 'border-transparent', 'font-medium');

        btnLogic.classList.remove('text-primary', 'border-primary', 'font-semibold');
        btnLogic.classList.add('text-slate-500', 'border-transparent', 'font-medium');
    } else {
        contextContent.classList.add('hidden');
        logicContent.classList.remove('hidden');

        btnLogic.classList.add('text-primary', 'border-primary', 'font-semibold');
        btnLogic.classList.remove('text-slate-500', 'border-transparent', 'font-medium');

        btnContext.classList.remove('text-primary', 'border-primary', 'font-semibold');
        btnContext.classList.add('text-slate-500', 'border-transparent', 'font-medium');
    }
}
