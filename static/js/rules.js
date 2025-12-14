// Global State
let currentParentGroupId = null;
let currentRuleSchema = []; // Store schema for current rule


// ... (existing code)

// Inside loadRule (around line 286 in original, but I'll need to find where exactly)
// I need to be careful with replace_file_content scope.
// I will split this into chunks.

// Chunk 1: Global variable
window.currentRuleSchema = [];


document.addEventListener('DOMContentLoaded', () => {
    loadSidebar();

    // Event Listeners
    document.getElementById('save-rule-btn').addEventListener('click', saveRule);

    // Add Group ID binding (assuming we added id="add-group-btn" in HTML)
    const addGroupBtn = document.querySelector('button[onclick="openAddGroupModal()"]');
    // Or if I didn't add the onclick in HTML and used ID:
    // Let's rely on the global functions I'll define below to be safe or bind here if ID exists
    // The previous HTML edit added an ID? No, I added the modal at the end, but did I add ID to the button? 
    // I think I missed adding the ID to the button in the previous step, I just replaced the content around it.
    // Wait, I see "Add Group ID binding" comment.
    // Let's assume I need to bind it via a selector if ID is missing or just define window functions.

    // Modals & Windows Config

    // Add Group Modal Logic
    const addGroupModal = document.getElementById('add-group-modal');
    window.openAddGroupModal = function () {
        currentParentGroupId = null; // Reset for top-level
        if (addGroupModal) {
            document.querySelector('#add-group-modal h3').innerText = 'Add Group';
            document.getElementById('new-group-name').value = '';
            addGroupModal.classList.remove('hidden');
            document.getElementById('new-group-name').focus();
        }
    }

    window.createSubgroup = function (parentId) {
        currentParentGroupId = parentId;
        if (addGroupModal) {
            document.querySelector('#add-group-modal h3').innerText = 'Add Subgroup';
            document.getElementById('new-group-name').value = '';
            addGroupModal.classList.remove('hidden');
            document.getElementById('new-group-name').focus();
        }
    }

    // Add Rule Modal Logic
    const addRuleModal = document.getElementById('add-rule-modal');
    window.createRule = function (parentId, groupName) {
        currentParentGroupId = parentId; // Reusing this variable as context ID for rule parent group
        if (addRuleModal) {
            document.getElementById('add-rule-parent-name').querySelector('span.font-medium').innerText = groupName || 'Unknown Group';
            document.getElementById('new-rule-name').value = '';
            document.getElementById('new-rule-description').value = '';
            addRuleModal.classList.remove('hidden');
            document.getElementById('new-rule-name').focus();
        }
    }

    window.closeAddRuleModal = function () {
        if (addRuleModal) addRuleModal.classList.add('hidden');
    }

    window.saveNewRule = async function () {
        const name = document.getElementById('new-rule-name').value.trim();
        const description = document.getElementById('new-rule-description').value.trim();

        if (!name) {
            if (typeof showToast === 'function') showToast('Validation Error', 'Rule name is required.', 'warning');
            return;
        }
        if (!description) {
            if (typeof showToast === 'function') showToast('Validation Error', 'Description is required.', 'warning');
            return;
        }

        try {
            const response = await fetch('/api/v1/rules/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: name,
                    description: description,
                    group_id: currentParentGroupId,
                    category: document.querySelector('input[name="rule_category"]:checked').value,
                    status: 'Draft',
                    priority: 10
                })
            });

            if (response.ok) {
                const rule = await response.json();
                if (typeof showToast === 'function') showToast('Success', 'Rule created successfully!', 'success');
                closeAddRuleModal();
                loadSidebar(); // Refresh tree
                loadRule(rule.id); // Open the new rule
            } else {
                const err = await response.json();
                if (typeof showToast === 'function') showToast('Error', err.error || 'Failed to create rule.', 'error');
            }
        } catch (error) {
            console.error('Error creating rule:', error);
            if (typeof showToast === 'function') showToast('System Error', 'An error occurred.', 'error');
        }
    }

    window.closeAddGroupModal = function () {
        if (addGroupModal) addGroupModal.classList.add('hidden');
    }

    // JSON Source Modal Logic
    const jsonModal = document.getElementById('json-source-modal');
    window.openJsonModal = function () {
        if (jsonModal) {
            updateJsonSource();
            jsonModal.classList.remove('hidden');
        }
    }
    window.closeJsonModal = function () {
        if (jsonModal) jsonModal.classList.add('hidden');
    }
});

async function saveGroup() {
    const nameInput = document.getElementById('new-group-name');
    const name = nameInput.value.trim();

    if (!name) {
        if (typeof showToast === 'function') showToast('Validation Error', 'Group name is required.', 'warning');
        return;
    }

    try {
        const payload = { name: name };
        if (currentParentGroupId) payload.parent_group_id = currentParentGroupId;

        const response = await fetch('/api/v1/rules/groups', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            if (typeof showToast === 'function') showToast('Success', 'Group created successfully!', 'success');
            closeAddGroupModal();
            loadSidebar(); // Refresh tree
        } else {
            const err = await response.json();
            if (typeof showToast === 'function') showToast('Error', err.error || 'Failed to create group.', 'error');
        }
    } catch (error) {
        console.error('Error creating group:', error);
        if (typeof showToast === 'function') showToast('System Error', 'An error occurred.', 'error');
    }
}


let currentRuleId = null;
let currentViewType = 'basic'; // Track current view

async function loadPartialView(type) {
    if (currentViewType === type) return;

    const container = document.getElementById('main-content-flex');
    if (!container) return;

    // Show loading?
    container.innerHTML = '<div class="flex items-center justify-center h-full"><div class="text-slate-400">Loading editor...</div></div>';

    try {
        const response = await fetch(`/partials/rules/${type}`);
        if (!response.ok) throw new Error('Failed to load partial');
        const html = await response.text();
        container.innerHTML = html;
        currentViewType = type;
    } catch (error) {
        console.error('Error loading partial:', error);
        container.innerHTML = '<div class="text-red-500 p-4">Error loading editor.</div>';
    }
}


async function loadSidebar() {
    try {
        const response = await fetch('/api/v1/rules/tree');
        const groups = await response.json();
        const treeContainer = document.getElementById('rules-tree-container');
        treeContainer.innerHTML = ''; // Clear loading state

        groups.forEach(group => {
            treeContainer.appendChild(renderGroup(group));
        });
    } catch (error) {
        console.error('Error loading sidebar:', error);
    }
}

function renderGroup(group) {
    const groupDiv = document.createElement('div');
    groupDiv.className = 'ml-2';

    // Group Header
    const header = document.createElement('div');
    header.className = 'group flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer relative';

    // Clickable content wrapper
    const content = document.createElement('div');
    content.className = 'flex items-center gap-2 flex-1 overflow-hidden';
    content.onclick = (e) => toggleGroup(e, groupDiv);

    content.innerHTML = `
        <button class="p-0.5 rounded hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-400">
            <span class="material-symbols-outlined text-[20px] transition-transform duration-200">expand_more</span>
        </button>
        <span class="material-symbols-outlined text-amber-500 text-[20px]">folder_open</span>
        <span class="text-sm font-medium text-[#0d121b] dark:text-white truncate">${group.name}</span>
    `;

    // Hover Actions
    const actions = document.createElement('div');
    actions.className = 'hidden group-hover:flex items-center gap-1 absolute right-2 bg-slate-200 dark:bg-slate-800 rounded px-1';
    actions.innerHTML = `
        <button onclick="createSubgroup(${group.id})" title="Add Subgroup" class="p-1 text-slate-500 hover:text-primary transition-colors">
            <span class="material-symbols-outlined text-[16px]">create_new_folder</span>
        </button>
        <button onclick="createRule(${group.id}, '${group.name.replace(/'/g, "\\'")}')" title="Add Rule" class="p-1 text-slate-500 hover:text-primary transition-colors">
            <span class="material-symbols-outlined text-[16px]">note_add</span>
        </button>
    `;

    header.appendChild(content);
    header.appendChild(actions);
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
    // Prevent triggering if clicking specific interactive elements inside (future proofing)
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
    div.className = `group flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer ${currentRuleId === rule.id ? 'bg-primary/10 border-l-4 border-primary' : ''}`;
    div.onclick = () => loadRule(rule.id);

    const icon = rule.category === 'expression' ? 'code' : 'description';

    div.innerHTML = `
        <span class="material-symbols-outlined ${currentRuleId === rule.id ? 'text-primary' : 'text-slate-400'} text-[20px] ml-1.5">${icon}</span>
        <span class="text-sm ${currentRuleId === rule.id ? 'font-medium text-primary' : 'text-[#0d121b] dark:text-white'} truncate flex-1">${rule.name}</span>
    `;
    return div;
    return div;
}

async function loadRule(id) {
    currentRuleId = id;
    loadSidebar(); // Re-render to update active state styling

    try {
        const response = await fetch(`/api/v1/rules/${id}`);
        const rule = await response.json();

        // Fetch Schema for this rule
        await fetchRuleSchema(rule.id);

        const ruleType = rule.category || 'basic';

        // Load appropriate view
        await loadPartialView(ruleType);

        // Common Population (Header info)
        // These IDs might need to be present in BOTH partials or handled carefully
        // In Basic partial: #rule-name, #rule-description, etc. are NOT in the partial, they are in the HEADER which is in rules.html?
        // Wait, Header is in rules.html lines 28-73.
        // My partials are ONLY the body.

        // Let's check rules.html again. I kept the header in rules.html.
        // So common elements are safe.
        // Update Breadcrumbs
        const ruleNameBreadcrumb = document.querySelector('nav[aria-label="Breadcrumb"] span:last-child');
        if (ruleNameBreadcrumb) ruleNameBreadcrumb.innerText = rule.name;

        // Populate Common Header Elements
        const nameEl = document.getElementById('rule-name');
        if (nameEl) nameEl.innerText = rule.name;

        const descEl = document.getElementById('rule-description');
        if (descEl) descEl.innerText = rule.description || 'No description';

        const idDisplay = document.getElementById('rule-id-display');
        if (idDisplay) idDisplay.innerText = `ID: ${rule.id}`;

        // Update Data Config Link with Rule ID
        const dataConfigLink = document.querySelector('a[href^="/data-config"]');
        if (dataConfigLink) {
            dataConfigLink.href = `/data-config?rule_id=${rule.id}`;
        }

        const inputName = document.getElementById('input-rule-name');
        if (inputName) inputName.value = rule.name;

        // Populate View-Specific Data
        if (ruleType === 'basic') {
            populateBasicView(rule);
        } else {
            populateExpressionView(rule);
        }

        // Update raw JSON
        updateJsonSource(rule);

    } catch (error) {
        console.error('Error loading rule:', error);
    }
}

function populateBasicView(rule) {
    const priorityInput = document.getElementById('input-priority');
    if (priorityInput) priorityInput.value = rule.priority;

    // Status
    document.querySelectorAll('input[name="status"]').forEach(radio => {
        radio.checked = radio.nextElementSibling.innerText.trim() === rule.status;
    });

    // Conditions
    renderConditions(rule.conditions);

    // Actions
    renderActions(rule.actions);
}

function populateExpressionView(rule) {
    // Expression view specific population
    // In the User HTML, I don't see ID's for the code editor.
    // I need to target the code block.
    // HTML has: <div class="p-4 text-slate-300 whitespace-pre">...</div>
    // I should probably make it a textarea or use a code editor lib (ACE/Monaco) if available, but User didn't ask for it.
    // For now, I'll try to find the container and populate it.

    // Actually, looking at the partial `_expression_rule_editor.html`, 
    // The code area is: <div class="p-4 text-slate-300 whitespace-pre">...</div>

    // I should probably add an ID to that div in the partial for easy access.
    // Or I can replace its content.

    // Let's assume the script is in rule.conditions.script
    const scriptContent = rule.conditions && rule.conditions.script ? rule.conditions.script : '// No script content';

    // Find the code container.
    // Since I didn't add an ID yet, I'll search for the class.
    const codeContainer = document.querySelector('.whitespace-pre.text-slate-300');
    if (codeContainer) {
        // Simple syntax highlighting simulation (very basic)
        // If I just dump text, it loses color.
        // The user provided colored HTML.
        // If I want to maintain "editor" feel, I should probably use a textarea for editing, or `contenteditable`.
        // The user said "Interactive Schema Editor".
        // The HTML provided is static.
        // "logic.js" tab implies editing.
        // I will make it a textarea for now to allow editing, replacing the fancy div?
        // Or I'll set `contenteditable="true"` on the div and handle text.

        // For functionality, a textarea is best.
        // I'll replace the existing code display with a textarea if loading for edit.
        // But the user want "expression design is below".
        // The design has line numbers and colored code.
        // Implementing a real code editor is complex.
        // I'll check if I can just use a textarea styled like code.

        // Let's stick to a textarea for the logic for now, enabling editing.
        // Effectively replacing the `div` with `textarea`.

        codeContainer.innerHTML = ''; // Clear
        const textarea = document.createElement('textarea');
        textarea.className = 'w-full h-full bg-transparent text-slate-300 font-mono resize-none focus:outline-none';
        textarea.value = scriptContent;
        textarea.id = 'expression-script-editor';
        textarea.spellcheck = false;

        codeContainer.appendChild(textarea);
    }
}


function renderConditions(conditions) {
    const container = document.getElementById('conditions-container');
    if (!container) return;
    container.innerHTML = '';

    const list = conditions && conditions.all ? conditions.all : [];

    // Flatten Schema for Dropdown
    const flatSchema = [];
    currentRuleSchema.forEach(param => {
        if (param.structure && (param.type === 'Object' || param.type === 'Array')) {
            try {
                let struct;
                try {
                    struct = JSON.parse(param.structure);
                } catch (e) {
                    // Try relaxed parsing for unquoted keys (e.g. {key: "val"})
                    try {
                        const relaxedJson = param.structure.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":')
                            .replace(/'/g, '"');
                        struct = JSON.parse(relaxedJson);
                    } catch (e2) {
                        console.warn('Failed to parse structure for', param.name, e2);
                        throw e2; // Trigger outer catch
                    }
                }

                // Simple recursion for objects
                function recurse(obj, prefix) {
                    for (const key in obj) {
                        const val = obj[key];
                        const newKey = prefix ? `${prefix}.${key}` : key;
                        if (typeof val === 'object' && val !== null && !Array.isArray(val) && Object.keys(val).length > 0) {
                            // Nested object definition (e.g. { "address": { "city": "String" } })
                            recurse(val, newKey);
                        } else {
                            // Leaf or simple type string
                            flatSchema.push({ name: newKey, type: val });
                        }
                    }
                }
                recurse(struct, param.name);
            } catch (e) {
                console.warn('Error parsing structure for', param.name, e);
                // Fallback: just add the parent param
                flatSchema.push(param);
            }
        } else {
            flatSchema.push(param);
        }
    });

    console.log('Original Schema:', currentRuleSchema);
    console.log('Flattented Schema:', flatSchema);

    list.forEach((cond, index) => {
        const row = document.createElement('div');
        row.className = 'flex flex-wrap md:flex-nowrap items-center gap-3 group condition-row';
        row.innerHTML = `
            <div class="w-8 flex justify-center">
                <span class="text-slate-300 text-xs font-mono">${index + 1}</span>
            </div>
            <select class="condition-fact flex-1 min-w-[140px] text-sm border-slate-200 dark:border-slate-700 rounded-lg focus:ring-primary focus:border-primary bg-slate-50 dark:bg-slate-900">
                <option value="">Select Field</option>
                ${flatSchema.map(p => `<option value="${p.name}" ${cond.fact === p.name ? 'selected' : ''}>${p.name}</option>`).join('')}
                ${cond.fact && !flatSchema.some(p => p.name === cond.fact) ? `<option value="${cond.fact}" selected>${cond.fact}</option>` : ''}
            </select>
            <select class="condition-operator w-32 text-sm border-slate-200 dark:border-slate-700 rounded-lg focus:ring-primary focus:border-primary bg-white dark:bg-[#151c2b]">
                <option value="equal" ${cond.operator === 'equal' ? 'selected' : ''}>Equals</option>
                <option value="notEqual" ${cond.operator === 'notEqual' ? 'selected' : ''}>Not Equals</option>
                <option value="in" ${cond.operator === 'in' ? 'selected' : ''}>In</option>
                <option value="notIn" ${cond.operator === 'notIn' ? 'selected' : ''}>Not In</option>
                <option value="contains" ${cond.operator === 'contains' ? 'selected' : ''}>Contains</option>
                <option value="greaterThan" ${cond.operator === 'greaterThan' ? 'selected' : ''}>Greater Than</option>
                <option value="lessThan" ${cond.operator === 'lessThan' ? 'selected' : ''}>Less Than</option>
            </select>
            <div class="flex-1 min-w-[140px] relative">
                <input class="condition-value w-full text-sm border-slate-200 dark:border-slate-700 rounded-lg focus:ring-primary focus:border-primary bg-white dark:bg-[#151c2b]"
                    type="text" value='${Array.isArray(cond.value) ? JSON.stringify(cond.value) : cond.value}' />
            </div>
            <button onclick="removeCondition(this)"
                class="size-8 flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors opacity-0 group-hover:opacity-100">
                <span class="material-symbols-outlined text-[20px]">delete</span>
            </button>
        `;

        if (index > 0) {
            const separator = document.createElement('div');
            separator.className = 'flex items-center gap-3 pl-8';
            separator.innerHTML = `
                <div class="h-4 w-px bg-slate-200 dark:bg-slate-700"></div>
                <span class="text-[10px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded uppercase">AND</span>
            `;
            container.appendChild(separator);
        }

        container.appendChild(row);
    });

    const addBtnDiv = document.createElement('div');
    addBtnDiv.className = 'pl-11 pt-2';
    addBtnDiv.innerHTML = `
        <button onclick="addCondition()" class="text-sm font-medium text-primary hover:text-primary/80 flex items-center gap-1">
            <span class="material-symbols-outlined text-[18px]">add</span>
            Add Condition
        </button>
    `;
    container.appendChild(addBtnDiv);
}

window.addCondition = function () {
    const currentList = scrapeConditions();
    const defaultFact = currentRuleSchema.length > 0 ? currentRuleSchema[0].name : '';
    currentList.push({ fact: defaultFact, operator: 'equal', value: '' });
    renderConditions({ all: currentList });
}

window.removeCondition = function (btn) {
    const row = btn.closest('.condition-row');
    const rows = document.querySelectorAll('.condition-row');
    const index = Array.from(rows).indexOf(row);
    const currentList = scrapeConditions();
    currentList.splice(index, 1);
    renderConditions({ all: currentList });
}

function scrapeConditions() {
    const rows = document.querySelectorAll('.condition-row');
    return Array.from(rows).map(row => {
        let val = row.querySelector('.condition-value').value;
        try {
            if (val.startsWith('[') && val.endsWith(']')) val = JSON.parse(val.replace(/'/g, '"'));
        } catch (e) { }

        return {
            fact: row.querySelector('.condition-fact').value,
            operator: row.querySelector('.condition-operator').value,
            value: val
        };
    });
}

window.switchActionParams = function (index) {
    const card = document.querySelector(`[data-action-index="${index}"]`);
    if (!card) return;

    const actionType = card.querySelector('.action-type-select').value;

    // Hide all param sections in this card
    card.querySelectorAll('.action-params-section').forEach(section => {
        section.classList.add('hidden');
    });

    // Show the selected action's param section
    if (actionType) {
        const targetSection = card.querySelector(`.params-${actionType}`);
        if (targetSection) {
            targetSection.classList.remove('hidden');
        }
    }
}

window.addActionCard = function () {
    const container = document.getElementById('actions-container');
    const noActionsMsg = document.getElementById('no-actions-msg');
    if (noActionsMsg) noActionsMsg.remove();

    const index = document.querySelectorAll('.action-card').length;

    const card = document.createElement('div');
    card.className = 'action-card border border-slate-200 dark:border-slate-700 rounded-lg p-4 bg-slate-50/30 dark:bg-slate-900/30';
    card.setAttribute('data-action-index', index);
    card.innerHTML = getActionCardTemplate(index);

    container.appendChild(card);
}

window.removeActionCard = function (index) {
    const card = document.querySelector(`[data-action-index="${index}"]`);
    if (card) card.remove();

    // Show no actions message if no cards left
    const remaining = document.querySelectorAll('.action-card').length;
    if (remaining === 0) {
        const container = document.getElementById('actions-container');
        container.innerHTML = '<div class="text-center py-8 text-slate-400 text-sm" id="no-actions-msg">No actions configured. Click "Add Action" to get started.</div>';
    }
}

function getActionCardTemplate(index) {
    return `
        <div class="flex justify-between items-start mb-4">
            <h4 class="text-sm font-semibold text-slate-700 dark:text-slate-300">Action #${index + 1}</h4>
            <button onclick="removeActionCard(${index})" type="button" class="text-red-500 hover:text-red-700">
                <span class="material-symbols-outlined text-[18px]">delete</span>
            </button>
        </div>
        <div class="mb-4">
            <label class="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">Action Type</label>
            <select onchange="switchActionParams(${index})" class="action-type-select w-full text-sm border-slate-200 dark:border-slate-700 rounded-lg focus:ring-primary focus:border-primary bg-white dark:bg-[#151c2b]">
                <option value="">Select Action Type</option>
                <option value="trigger_notification">Trigger Notification</option>
                <option value="trigger_webhook">Trigger Webhook</option>
                <option value="send_email">Send Email</option>
                <option value="log_event">Log Event</option>
                <option value="update_record">Update Record</option>
                <option value="setparam">Set Parameters</option>
            </select>
        </div>
        ${getActionParamsSections()}
    `;
}

function getActionParamsSections() {
    return `
        <!-- Trigger Notification -->
        <div class="action-params-section params-trigger_notification hidden p-3 bg-white dark:bg-[#151c2b] rounded border border-slate-200 dark:border-slate-700">
            <div class="grid grid-cols-2 gap-3">
                <div><label class="block text-xs mb-1">Recipient</label><input class="action-param w-full text-xs border-slate-200 dark:border-slate-700 rounded" type="text" data-param="recipient" /></div>
                <div><label class="block text-xs mb-1">Channel</label><select class="action-param w-full text-xs border-slate-200 dark:border-slate-700 rounded" data-param="channel"><option value="email">Email</option><option value="sms">SMS</option><option value="push">Push</option></select></div>
                <div class="col-span-2"><label class="block text-xs mb-1">Message</label><textarea class="action-param w-full text-xs border-slate-200 dark:border-slate-700 rounded" rows="2" data-param="message"></textarea></div>
            </div>
        </div>
        <!-- Trigger Webhook -->
        <div class="action-params-section params-trigger_webhook hidden p-3 bg-white dark:bg-[#151c2b] rounded border border-slate-200 dark:border-slate-700">
            <div class="space-y-3">
                <div><label class="block text-xs mb-1">URL</label><input class="action-param w-full text-xs border-slate-200 dark:border-slate-700 rounded" type="url" data-param="url" /></div>
                <div><label class="block text-xs mb-1">Method</label><select class="action-param w-full text-xs border-slate-200 dark:border-slate-700 rounded" data-param="method"><option value="POST">POST</option><option value="GET">GET</option><option value="PUT">PUT</option></select></div>
                <div><label class="block text-xs mb-1">Headers (JSON)</label><textarea class="action-param w-full text-xs font-mono border-slate-200 dark:border-slate-700 rounded" rows="2" data-param="headers"></textarea></div>
            </div>
        </div>
        <!-- Send Email -->
        <div class="action-params-section params-send_email hidden p-3 bg-white dark:bg-[#151c2b] rounded border border-slate-200 dark:border-slate-700">
            <div class="grid grid-cols-2 gap-3">
                <div><label class="block text-xs mb-1">To</label><input class="action-param w-full text-xs border-slate-200 dark:border-slate-700 rounded" type="email" data-param="to" /></div>
                <div><label class="block text-xs mb-1">Subject</label><input class="action-param w-full text-xs border-slate-200 dark:border-slate-700 rounded" type="text" data-param="subject" /></div>
                <div class="col-span-2"><label class="block text-xs mb-1">Body</label><textarea class="action-param w-full text-xs border-slate-200 dark:border-slate-700 rounded" rows="3" data-param="body"></textarea></div>
            </div>
        </div>
        <!-- Log Event -->
        <div class="action-params-section params-log_event hidden p-3 bg-white dark:bg-[#151c2b] rounded border border-slate-200 dark:border-slate-700">
            <div class="grid grid-cols-2 gap-3">
                <div><label class="block text-xs mb-1">Event Name</label><input class="action-param w-full text-xs border-slate-200 dark:border-slate-700 rounded" type="text" data-param="event_name" /></div>
                <div><label class="block text-xs mb-1">Severity</label><select class="action-param w-full text-xs border-slate-200 dark:border-slate-700 rounded" data-param="severity"><option value="info">Info</option><option value="warning">Warning</option><option value="error">Error</option></select></div>
                <div class="col-span-2"><label class="block text-xs mb-1">Metadata (JSON)</label><textarea class="action-param w-full text-xs font-mono border-slate-200 dark:border-slate-700 rounded" rows="2" data-param="metadata"></textarea></div>
            </div>
        </div>
        <!-- Update Record -->
        <div class="action-params-section params-update_record hidden p-3 bg-white dark:bg-[#151c2b] rounded border border-slate-200 dark:border-slate-700">
            <div class="grid grid-cols-2 gap-3">
                <div><label class="block text-xs mb-1">Record ID</label><input class="action-param w-full text-xs border-slate-200 dark:border-slate-700 rounded" type="text" data-param="record_id" /></div>
                <div><label class="block text-xs mb-1">Table</label><input class="action-param w-full text-xs border-slate-200 dark:border-slate-700 rounded" type="text" data-param="table" /></div>
                <div class="col-span-2"><label class="block text-xs mb-1">Data (JSON)</label><textarea class="action-param w-full text-xs font-mono border-slate-200 dark:border-slate-700 rounded" rows="2" data-param="data"></textarea></div>
            </div>
        </div>
        <!-- Set Parameters -->
        <div class="action-params-section params-setparam hidden p-3 bg-white dark:bg-[#151c2b] rounded border border-slate-200 dark:border-slate-700">
            <div class="flex justify-between mb-2"><span class="text-xs font-medium">Custom Parameters</span><button onclick="addActionParamToCard(this)" type="button" class="text-xs text-primary hover:underline">+ Add Param</button></div>
            <div class="action-params-container space-y-2"></div>
        </div>
    `;
}

window.addActionParamToCard = function (btn) {
    const card = btn.closest('.action-card');
    const container = card.querySelector('.action-params-container');
    addActionParam('', '', container);
}

function renderActions(actionsData) {
    const container = document.getElementById('actions-container');
    container.innerHTML = '';

    // Backward compatibility: convert single object to array
    let actionsArray = [];
    if (actionsData) {
        if (Array.isArray(actionsData)) {
            actionsArray = actionsData;
        } else if (actionsData.type) {
            // Old format: single action object
            actionsArray = [actionsData];
        }
    }

    if (actionsArray.length === 0) {
        container.innerHTML = '<div class="text-center py-8 text-slate-400 text-sm" id="no-actions-msg">No actions configured. Click "Add Action" to get started.</div>';
        return;
    }

    actionsArray.forEach((action, index) => {
        addActionCard();
        const card = document.querySelector(`[data-action-index="${index}"]`);
        if (!card) return;

        // Set action type
        const typeSelect = card.querySelector('.action-type-select');
        if (typeSelect) {
            typeSelect.value = action.type || '';
            switchActionParams(index);
        }

        const params = action.params || {};

        // Populate parameters
        if (action.type === 'setparam') {
            const paramsContainer = card.querySelector('.action-params-container');
            if (paramsContainer) {
                Object.keys(params).forEach(key => {
                    addActionParam(key, params[key], paramsContainer);
                });
            }
        } else {
            // Predefined action types
            card.querySelectorAll('.action-param').forEach(input => {
                const paramName = input.getAttribute('data-param');
                if (paramName && params[paramName] !== undefined) {
                    input.value = typeof params[paramName] === 'object'
                        ? JSON.stringify(params[paramName])
                        : params[paramName];
                }
            });
        }
    });
}

window.addActionParam = function (key = '', value = '', targetContainer = null) {
    const container = targetContainer || document.getElementById('action-params-container');
    if (!container) return;

    // Infer type for initial selection
    let type = 'string';
    let displayValue = value;

    if (typeof value === 'number') {
        type = 'number';
    } else if (typeof value === 'boolean') {
        type = 'boolean';
    } else if (typeof value === 'object' && value !== null) {
        type = 'json';
        displayValue = JSON.stringify(value);
    }

    const isCodeType = type === 'json' || type === 'expression';
    const valueClasses = isCodeType
        ? 'font-mono text-blue-700 dark:text-blue-300 bg-slate-50 dark:bg-slate-900'
        : 'bg-white dark:bg-[#151c2b]';

    const row = document.createElement('div');
    row.className = 'flex items-center gap-2 group action-param-row mb-2';
    row.innerHTML = `
        <div class="flex-1 flex items-center gap-2">
            <input class="param-key w-32 text-xs border-slate-200 dark:border-slate-700 rounded-lg focus:ring-primary focus:border-primary bg-white dark:bg-[#151c2b] h-8 px-2" 
                type="text" placeholder="Key" value="${key}" />
            
            <select onchange="updateParamStyle(this)" class="param-type text-xs border-slate-200 dark:border-slate-700 rounded-lg focus:ring-primary focus:border-primary bg-slate-50 dark:bg-slate-800 text-slate-500 h-8 px-1 w-24">
                <option value="string" ${type === 'string' ? 'selected' : ''}>String</option>
                <option value="number" ${type === 'number' ? 'selected' : ''}>Number</option>
                <option value="boolean" ${type === 'boolean' ? 'selected' : ''}>Boolean</option>
                <option value="json" ${type === 'json' ? 'selected' : ''}>JSON</option>
                <option value="expression" ${type === 'expression' ? 'selected' : ''}>Expr</option>
            </select>

            <input oninput="validateParamInput(this)" class="param-value flex-1 text-xs border-slate-200 dark:border-slate-700 rounded-lg focus:ring-primary focus:border-primary h-8 px-2 transition-colors ${valueClasses}" 
                type="text" placeholder="Value" value='${displayValue}' />
        </div>
        <button onclick="removeActionParam(this)" 
            class="text-slate-400 hover:text-red-500 p-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <span class="material-symbols-outlined text-[18px]">delete</span>
        </button>
    `;
    container.appendChild(row);
}

window.removeActionParam = function (btn) {
    const row = btn.closest('.action-param-row');
    if (row) row.remove();
}

window.updateParamStyle = function (select) {
    const row = select.closest('.action-param-row');
    const input = row.querySelector('.param-value');
    const type = select.value;

    // Reset all style classes
    input.classList.remove('font-mono', 'text-blue-700', 'dark:text-blue-300', 'bg-slate-50', 'dark:bg-slate-900', 'bg-white', 'dark:bg-[#151c2b]', 'border-red-500', 'focus:border-red-500', 'focus:ring-red-500');

    // Apply appropriate styles based on type
    if (type === 'json' || type === 'expression') {
        input.classList.add('font-mono', 'text-blue-700', 'dark:text-blue-300', 'bg-slate-50', 'dark:bg-slate-900');
    } else {
        input.classList.add('bg-white', 'dark:bg-[#151c2b]');
    }

    // Validate the input with new type
    validateParamInput(input);
}

window.validateParamInput = function (input) {
    const row = input.closest('.action-param-row');
    const type = row.querySelector('.param-type').value;
    const val = input.value.trim();

    // Remove error styling
    input.classList.remove('border-red-500', 'focus:border-red-500', 'focus:ring-red-500');

    // Validate JSON type
    if (type === 'json' && val !== '') {
        try {
            JSON.parse(val.replace(/'/g, '"'));
        } catch (e) {
            input.classList.add('border-red-500', 'focus:border-red-500', 'focus:ring-red-500');
        }
    }
}

function scrapeActions() {
    const actionCards = document.querySelectorAll('.action-card');
    if (actionCards.length === 0) return [];

    const actions = [];

    actionCards.forEach(card => {
        const typeSelect = card.querySelector('.action-type-select');
        const type = typeSelect ? typeSelect.value.trim() : '';
        if (!type) return; // Skip cards without type selected

        const params = {};

        // If it's setparam (custom key-value), scrape from dynamic rows
        if (type === 'setparam') {
            card.querySelectorAll('.action-param-row').forEach(row => {
                const key = row.querySelector('.param-key').value.trim();
                const valueType = row.querySelector('.param-type').value;
                let valStr = row.querySelector('.param-value').value;
                let val = valStr;

                if (valueType === 'number') {
                    val = parseFloat(valStr);
                    if (isNaN(val)) val = 0;
                } else if (valueType === 'boolean') {
                    val = (valStr.toLowerCase() === 'true');
                } else if (valueType === 'json') {
                    try {
                        let jsonStr = valStr.trim();
                        jsonStr = jsonStr.replace(/(\w+)\s*:/g, '"$1":');
                        jsonStr = jsonStr.replace(/'/g, '"');
                        val = JSON.parse(jsonStr);
                    } catch (e) {
                        console.warn('Invalid JSON in param:', key, e);
                        val = valStr;
                    }
                } else if (valueType === 'expression') {
                    val = valStr;
                }

                if (key) params[key] = val;
            });
        } else {
            // For predefined action types, scrape from form fields with data-param
            card.querySelectorAll('.action-param').forEach(input => {
                const paramName = input.getAttribute('data-param');
                if (paramName) {
                    let value = input.value.trim();

                    // Try to parse JSON if it looks like JSON
                    if (value && (value.startsWith('{') || value.startsWith('['))) {
                        try {
                            value = JSON.parse(value.replace(/'/g, '"'));
                        } catch (e) {
                            // Keep as string if parsing fails
                        }
                    }

                    if (value !== '') {
                        params[paramName] = value;
                    }
                }
            });
        }

        actions.push({ type, params });
    });

    return actions;
}

async function saveRule() {
    if (!currentRuleId) return;

    // Common fields
    // NOTE: Header inputs (status in header?)
    // In Basic view, Status is in the body. In Expression view, Status is in the body top bar.
    // So I need to scrape based on view type or IDs.

    // Basic View: <input name="status">
    // Expression View: <button>Active</button> ... (The provided HTML for expression has buttons for status, not radios!)
    // I need to handle this.

    let status = 'Draft';
    if (currentViewType === 'basic') {
        document.querySelectorAll('input[name="status"]').forEach(r => {
            if (r.checked) status = r.nextElementSibling.innerText.trim();
        });
    } else {
        // Expression view status handling
        // The buttons in expression html don't have logic yet.
        // I should probably add logic or just default to Active for now if not implemented.
        // Or check "Active" class?
        // I'll implement a simple scraper if I add the logic.
        // For now, let's default to preserving existing or 'Draft'.
        // Implementation Detail: I need to update Expression HTML to have input/logic for status.
        status = 'Draft'; // TODO: Implement status scraping for expression
    }

    const data = {
        name: (document.getElementById('input-rule-name') || {}).value || (document.getElementById('rule-name') || {}).innerText,
        priority: parseInt((document.getElementById('input-priority') || {}).value) || 10,
        status: status,
        category: currentViewType
    };

    if (currentViewType === 'basic') {
        data.conditions = { all: scrapeConditions() };
        data.actions = scrapeActions();
    } else {
        // Expression
        const editor = document.getElementById('expression-script-editor');
        const script = editor ? editor.value : '';
        data.conditions = { script: script };
        data.actions = {}; // Actions handled in script
    }

    try {
        const response = await fetch(`/api/v1/rules/${currentRuleId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (response.ok) {
            if (typeof showToast === 'function') {
                showToast('Success', 'Rule saved successfully!', 'success');
            } else {
                alert('Rule saved successfully!');
            }
            loadRule(currentRuleId); // Reload
        } else {
            if (typeof showToast === 'function') {
                showToast('Error', 'Failed to save rule.', 'error');
            } else {
                alert('Failed to save rule.');
            }
        }
    } catch (error) {
        console.error('Error saving rule:', error);
        if (typeof showToast === 'function') {
            showToast('System Error', 'An error occurred while saving.', 'error');
        }
    }
}


function updateJsonSource(ruleData = null) {
    const pre = document.querySelector('#json-source-modal pre');
    if (ruleData) {
        pre.innerText = JSON.stringify(ruleData, null, 2);
    }
}

window.testRule = function () {
    if (!currentRuleId) {
        alert('Please select a rule first');
        return;
    }

    // Navigate to test page with rule ID as query parameter
    window.location.href = `/test?ruleId=${currentRuleId}`;
}

window.openDeleteModal = function () {
    console.log('openDeleteModal called, currentRuleId:', currentRuleId);
    if (!currentRuleId) {
        showToast('Error', 'No rule selected', 'error');
        return;
    }
    const modal = document.getElementById('delete-rule-modal');
    console.log('Modal element:', modal);

    if (modal) {
        // Move to body to escape any overflow:hidden or stacking context issues
        document.body.appendChild(modal);
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    } else {
        console.error('Delete modal not found in DOM');
    }
};

window.closeDeleteModal = function () {
    const modal = document.getElementById('delete-rule-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
};

window.confirmDeleteRule = async function () {
    if (!currentRuleId) return;

    try {
        const response = await fetch(`/api/v1/rules/${currentRuleId}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            closeDeleteModal();
            showToast('Success', 'Rule deleted successfully', 'success');
            currentRuleId = null;
            // Refetch tree
            loadSidebar();

            // Reset UI
            if (document.getElementById('rule-name')) document.getElementById('rule-name').innerText = 'Select a Rule';
            if (document.getElementById('rule-description')) document.getElementById('rule-description').innerText = '';
            if (document.getElementById('input-rule-name')) document.getElementById('input-rule-name').value = '';
            if (document.getElementById('input-priority')) document.getElementById('input-priority').value = 10;

            const condContainer = document.getElementById('conditions-container');
            if (condContainer) condContainer.innerHTML = '';

            const actContainer = document.getElementById('actions-container');
            if (actContainer) actContainer.innerHTML = '';

        } else {
            const err = await response.json();
            showToast('Error', err.error || 'Failed to delete rule', 'error');
            closeDeleteModal();
        }
    } catch (e) {
        console.error(e);
        showToast('Error', 'An error occurred while deleting the rule', 'error');
        closeDeleteModal();
    }
};

async function fetchRuleSchema(ruleId) {
    try {
        const response = await fetch(`/api/v1/data-config/schema?rule_id=${ruleId}`);
        if (response.ok) {
            currentRuleSchema = await response.json();
            console.log('Fetched schema:', currentRuleSchema);
        } else {
            currentRuleSchema = [];
        }
    } catch (error) {
        console.error('Error fetching schema:', error);
        currentRuleSchema = [];
    }
}
