// Configure Monaco Loader
require.config({ paths: { 'vs': 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs' } });

document.addEventListener('DOMContentLoaded', () => {
    let newParamEditor;
    let editParamEditor;

    // Initialize Editors
    require(['vs/editor/editor.main'], function () {
        const isDark = document.documentElement.classList.contains('dark');
        const theme = isDark ? 'vs-dark' : 'vs';

        if (document.getElementById('new-param-structure-editor')) {
            newParamEditor = monaco.editor.create(document.getElementById('new-param-structure-editor'), {
                value: '{\n    "field": "String"\n}',
                language: 'json',
                theme: theme,
                minimap: { enabled: false },
                automaticLayout: true,
                scrollBeyondLastLine: false,
                fontSize: 12
            });
        }

        if (document.getElementById('edit-param-structure-editor')) {
            editParamEditor = monaco.editor.create(document.getElementById('edit-param-structure-editor'), {
                value: '{}',
                language: 'json',
                theme: theme,
                minimap: { enabled: false },
                automaticLayout: true,
                scrollBeyondLastLine: false,
                fontSize: 12
            });
        }
    });
    // Check for Rule ID
    const urlParams = new URLSearchParams(window.location.search);
    const currentRuleId = urlParams.get('rule_id');

    if (!currentRuleId) {
        alert('No Rule ID found. Data Config must be accessed from a specific rule.');
        return; // Stop execution
    }

    let currentSchemaParams = [];

    // Tab Elements
    const tabSchema = document.getElementById('tab-schema');
    const tabDataSources = document.getElementById('tab-datasources');
    const contentSchema = document.getElementById('content-schema');
    const contentDataSources = document.getElementById('content-datasources');

    // Tab Switching Logic
    function switchTab(activeTab, activeContent, inactiveTab, inactiveContent) {
        // Activate
        activeTab.classList.add('text-primary', 'border-primary');
        activeTab.classList.remove('text-slate-500', 'dark:text-slate-400', 'border-transparent');
        activeContent.classList.remove('hidden');

        // Deactivate
        inactiveTab.classList.remove('text-primary', 'border-primary');
        inactiveTab.classList.add('text-slate-500', 'dark:text-slate-400', 'border-transparent');
        inactiveContent.classList.add('hidden');
    }

    tabSchema.addEventListener('click', () => {
        switchTab(tabSchema, contentSchema, tabDataSources, contentDataSources);
    });

    tabDataSources.addEventListener('click', () => {
        switchTab(tabDataSources, contentDataSources, tabSchema, contentSchema);
        loadDataSources(); // Load data when tab is clicked
    });

    // --- Schema Functions ---
    loadSchemaParameters();

    async function loadSchemaParameters() {
        try {
            const response = await fetch(`/api/v1/data-config/schema?rule_id=${currentRuleId}`);
            const data = await response.json();
            currentSchemaParams = data;
            renderSchemaTable(data);
        } catch (error) {
            console.error('Error loading schema:', error);
        }
    }

    function renderSchemaTable(parameters) {
        const tbody = document.querySelector('#content-schema tbody');
        if (!tbody) return;
        tbody.innerHTML = '';

        parameters.forEach(param => {
            const tr = document.createElement('tr');
            tr.className = 'hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group active:bg-blue-50 dark:active:bg-blue-900/20';
            // Row click handler
            tr.onclick = (e) => {
                // Prevent if clicking action buttons
                if (e.target.closest('button')) return;
                editParameter(param.id);
            };

            tr.innerHTML = `
                <td class="px-6 py-4 font-medium text-slate-900 dark:text-white">
                    <div class="flex items-center gap-2">
                        <span class="material-symbols-outlined text-slate-400 text-[18px]">tag</span>
                        ${param.name}
                    </div>
                </td>
                <td class="px-6 py-4">
                    <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200">
                        ${param.type}
                    </span>
                </td>
                <td class="px-6 py-4 text-slate-500 dark:text-slate-400 font-mono">${param.default_value || 'null'}</td>
                <td class="px-6 py-4">
                     ${param.required ? '<span class="material-symbols-outlined text-green-600 text-[20px]">check_circle</span>' : '<span class="material-symbols-outlined text-slate-300 dark:text-slate-600 text-[20px]">remove</span>'}
                </td>
                <td class="px-6 py-4 text-right">
                    <button class="text-slate-400 hover:text-primary transition-colors p-1 opacity-0 group-hover:opacity-100" onclick="editParameter(${param.id})">
                        <span class="material-symbols-outlined text-[20px]">more_vert</span>
                    </button>
                    <button class="text-slate-400 hover:text-red-500 transition-colors p-1 opacity-0 group-hover:opacity-100 ml-1" onclick="deleteParameter(${param.id})">
                        <span class="material-symbols-outlined text-[20px]">delete</span>
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    // Edit Functionality
    window.editParameter = (id) => {
        const param = currentSchemaParams.find(p => p.id === id);
        if (!param) return;

        // Populate Sidebar
        document.getElementById('edit-param-id').value = param.id;
        document.getElementById('edit-param-name').value = param.name;
        document.getElementById('edit-param-type').value = param.type;

        // Trigger change event for structure toggle
        document.getElementById('edit-param-type').dispatchEvent(new Event('change'));

        document.getElementById('edit-param-default').value = param.default_value || '';
        document.getElementById('edit-param-required').checked = param.required;
        document.getElementById('edit-param-desc').value = param.description || '';
        document.getElementById('edit-param-desc').value = param.description || '';

        if (editParamEditor) {
            // Try to format if valid JSON
            let structureVal = param.structure || '{}';
            try {
                structureVal = JSON.stringify(JSON.parse(structureVal), null, 4);
            } catch (e) { }
            editParamEditor.setValue(structureVal);
        }

        // Highlight active row if detailed visual needed (optional)
    };

    // Update Button Logic
    const btnUpdateParam = document.getElementById('btn-update-param');
    if (btnUpdateParam) {
        btnUpdateParam.addEventListener('click', async () => {
            const id = document.getElementById('edit-param-id').value;
            if (!id) return alert('No parameter selected');

            const name = document.getElementById('edit-param-name').value;
            const type = document.getElementById('edit-param-type').value;
            const defaultValue = document.getElementById('edit-param-default').value;
            const required = document.getElementById('edit-param-required').checked;
            const description = document.getElementById('edit-param-desc').value;

            try {
                const response = await fetch(`/api/v1/data-config/schema/${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        name,
                        type,
                        default_value: defaultValue,
                        structure: ['Object', 'Array'].includes(type) ? (editParamEditor ? editParamEditor.getValue() : null) : null
                    })
                });

                if (response.ok) {
                    // Refresh data
                    loadSchemaParameters();
                    showToast('Success', 'Parameter updated successfully', 'success');
                } else {
                    showToast('Error', 'Failed to update parameter', 'error');
                }
            } catch (error) {
                console.error(error);
                showToast('Error', 'Error updating parameter', 'error');
            }
        });
    }

    // Cancel Button logic
    const btnCancelEdit = document.getElementById('btn-cancel-edit');
    if (btnCancelEdit) {
        btnCancelEdit.addEventListener('click', () => {
            // Clear form
            document.getElementById('edit-param-id').value = '';
            document.getElementById('edit-param-name').value = '';
            document.getElementById('edit-param-default').value = '';
            document.getElementById('edit-param-desc').value = '';
            document.getElementById('edit-param-desc').value = '';
            if (editParamEditor) editParamEditor.setValue('{}');
            document.getElementById('edit-param-required').checked = false;
            // Hide structure container
            const structContainer = document.getElementById('edit-param-structure-container');
            if (structContainer) {
                structContainer.classList.add('hidden');
                structContainer.classList.remove('flex');
            }
        })
    }

    window.deleteParameter = async (id) => {
        if (confirm('Delete parameter?')) {
            try {
                const response = await fetch(`/api/v1/data-config/schema/${id}`, { method: 'DELETE' });
                if (response.ok) {
                    loadSchemaParameters();
                    showToast('Success', 'Parameter deleted', 'success');
                } else {
                    showToast('Error', 'Failed to delete parameter', 'error');
                }
            } catch (e) {
                showToast('Error', 'Error deleting parameter', 'error');
            }
        }
    };

    // --- Dataset Functions (formerly Data Sources) ---
    async function loadDatasets() {
        try {
            const response = await fetch(`/api/v1/data-config/datasets?rule_id=${currentRuleId}`);
            const data = await response.json();
            renderDatasetsTable(data);
        } catch (error) {
            console.error('Error loading datasets:', error);
        }
    }

    function renderDatasetsTable(datasets) {
        const tbody = document.querySelector('#content-datasources tbody');
        if (!tbody) return;
        tbody.innerHTML = '';

        datasets.forEach(dataset => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="px-6 py-4 font-medium text-slate-900 dark:text-white">${dataset.name}</td>
                <td class="px-6 py-4">${dataset.type}</td>
                <td class="px-6 py-4">
                     <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                        ${dataset.data_source_name || 'N/A'}
                    </span>
                </td>
                 <td class="px-6 py-4 text-right">
                    <button class="text-slate-400 hover:text-red-500 transition-colors p-1" onclick="deleteDataset(${dataset.id})">
                        <span class="material-symbols-outlined text-[20px]">delete</span>
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    window.deleteDataset = async (id) => {
        if (confirm('Delete dataset?')) {
            try {
                const response = await fetch(`/api/v1/data-config/datasets/${id}`, { method: 'DELETE' });
                if (response.ok) {
                    loadDatasets();
                    showToast('Success', 'Dataset deleted', 'success');
                } else {
                    showToast('Error', 'Failed to delete dataset', 'error');
                }
            } catch (e) {
                showToast('Error', 'Error deleting dataset', 'error');
            }
        }
    };

    // Load Connections for Dropdown (Global, not per rule)
    async function loadConnectionsForDropdown() {
        try {
            const response = await fetch('/api/v1/data-config/datasources'); // Get actual connections
            const sources = await response.json();
            const select = document.getElementById('new-source-connection-id');
            if (select) {
                select.innerHTML = '<option value="">Select Connection</option>';
                sources.forEach(source => {
                    const option = document.createElement('option');
                    option.value = source.id;
                    option.textContent = source.name;
                    select.appendChild(option);
                });
            }
        } catch (error) {
            console.error('Error loading connections:', error);
        }
    }

    // --- Modals & UI Logic ---

    // Toggle Structure Editor
    const typeSelects = ['new-param-type', 'edit-param-type'];
    typeSelects.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('change', (e) => {
                const isStructured = ['Object', 'Array'].includes(e.target.value);
                // Determine which container to toggle
                const containerId = id === 'new-param-type' ? 'new-param-structure-container' : 'edit-param-structure-container';
                const container = document.getElementById(containerId);

                if (container) {
                    if (isStructured) {
                        container.classList.remove('hidden');
                        if (id === 'edit-param-type') container.classList.add('flex');

                        // Force layout update after visibility change
                        setTimeout(() => {
                            if (id === 'new-param-type' && newParamEditor) newParamEditor.layout();
                            if (id === 'edit-param-type' && editParamEditor) editParamEditor.layout();
                        }, 50);
                    } else {
                        container.classList.add('hidden');
                        if (id === 'edit-param-type') container.classList.remove('flex');
                    }
                }
            });
        }
    });

    // Helper to toggle modal
    function toggleModal(modalId, show) {
        const modal = document.getElementById(modalId);
        if (show) {
            modal.classList.remove('hidden');
        } else {
            modal.classList.add('hidden');
        }
    }

    // Add Parameter Modal
    const btnAddParameter = document.getElementById('btn-add-parameter');
    const modalAddParameter = 'modal-add-parameter';
    if (btnAddParameter) {
        btnAddParameter.addEventListener('click', () => toggleModal(modalAddParameter, true));
    }

    document.getElementById('btn-cancel-parameter').addEventListener('click', () => toggleModal(modalAddParameter, false));

    document.getElementById('btn-save-parameter').addEventListener('click', async () => {
        const name = document.getElementById('new-param-name').value;
        const type = document.getElementById('new-param-type').value;
        const defaultValue = document.getElementById('new-param-default').value;
        const required = document.getElementById('new-param-required').checked;

        if (!name) return alert('Name is required');

        try {
            const response = await fetch('/api/v1/data-config/schema', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    rule_id: currentRuleId,
                    name,
                    type,
                    structure: ['Object', 'Array'].includes(type) ? (newParamEditor ? newParamEditor.getValue() : null) : null
                })
            });

            if (response.ok) {
                toggleModal(modalAddParameter, false);
                // Clear inputs
                document.getElementById('new-param-name').value = '';
                document.getElementById('new-param-default').value = '';
                loadSchemaParameters();
                showToast('Success', 'Parameter added successfully', 'success');
            } else {
                const err = await response.json();
                showToast('Error', err.error || 'Failed to add parameter', 'error');
            }
        } catch (e) {
            console.error(e);
            showToast('Error', 'Failed to save parameter', 'error');
        }
    });

    // Add Dataset Modal
    const btnAddSource = document.getElementById('btn-add-source');
    const modalAddDataSource = 'modal-add-datasource';
    if (btnAddSource) {
        btnAddSource.addEventListener('click', () => {
            toggleModal(modalAddDataSource, true);
            loadConnectionsForDropdown(); // Load connections when modal opens
        });
    }

    document.getElementById('btn-cancel-source').addEventListener('click', () => toggleModal(modalAddDataSource, false));

    document.getElementById('btn-save-source').addEventListener('click', async () => {
        const name = document.getElementById('new-source-name').value;
        const type = document.getElementById('new-source-type').value;
        const objectName = document.getElementById('new-source-connection').value; // Object Name
        const sourceId = document.getElementById('new-source-connection-id').value;

        if (!name) return alert('Name is required');
        if (!objectName) return alert('Object name is required');
        if (!sourceId) return alert('Connection is required');

        try {
            const response = await fetch('/api/v1/data-config/datasets', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    rule_id: currentRuleId,
                    name,
                    type,
                    object_name: objectName,
                    data_source_id: sourceId
                })
            });

            if (response.ok) {
                toggleModal(modalAddDataSource, false);
                document.getElementById('new-source-name').value = '';
                document.getElementById('new-source-connection').value = '';
                loadDatasets();
                showToast('Success', 'Dataset added successfully', 'success');
            } else {
                const err = await response.json();
                showToast('Error', err.error || 'Failed to add dataset', 'error');
            }
        } catch (e) {
            console.error(e);
            showToast('Error', 'Failed to save dataset', 'error');
        }
    });

    // Fetch Fields Logic
    const btnFetchFields = document.getElementById('btn-fetch-fields');
    if (btnFetchFields) {
        btnFetchFields.addEventListener('click', async () => {
            const objectName = document.getElementById('new-source-connection').value;
            const sourceId = document.getElementById('new-source-connection-id').value;

            if (!objectName) return alert('Please enter an Object Name');
            // sourceId optional for now for mock check, but good to have if we expand

            const previewContainer = document.getElementById('fields-preview-container');
            const previewBody = document.getElementById('fields-preview-body');

            // Show loading state
            previewContainer.classList.remove('hidden');
            previewBody.innerHTML = '<tr><td colspan="2" class="px-3 py-2 text-center text-slate-500">Loading...</td></tr>';

            try {
                // Call Metadata API
                const response = await fetch(`/api/v1/data-config/metadata?object_name=${encodeURIComponent(objectName)}&source_id=${sourceId || ''}`);
                const fields = await response.json();

                previewBody.innerHTML = '';

                if (fields.length === 0) {
                    previewBody.innerHTML = '<tr><td colspan="2" class="px-3 py-2 text-center text-slate-500">No fields found or object does not exist.</td></tr>';
                    return;
                }

                fields.forEach(field => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td class="px-3 py-2 whitespace-nowrap text-sm text-slate-900 dark:text-slate-200">${field.name}</td>
                        <td class="px-3 py-2 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">${field.type}</td>
                    `;
                    previewBody.appendChild(tr);
                });

            } catch (e) {
                console.error(e);
                previewBody.innerHTML = '<tr><td colspan="2" class="px-3 py-2 text-center text-red-500">Error fetching fields</td></tr>';
            }
        });
    }

    // Metadata & Introspection (To be improved with real UI bindings later)
    // For now, this functionality is invoked when selecting a source in the edit sidebar (not yet fully implemented there)
});
