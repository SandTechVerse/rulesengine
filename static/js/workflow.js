class WorkflowEditor {
    constructor() {
        this.svg = document.getElementById('workflow-connections');
        this.container = document.querySelector('.workflow-canvas');
        this.draggedNode = null;
        this.offset = { x: 0, y: 0 };
        this.connections = [];
        this.tempPath = null;
        this.activePort = null;
        this.selectedConnection = null;

        this.init();
    }

    init() {
        // Initialize existing connections from DOM
        this.loadConnectionsFromDOM();

        // Node Dragging
        document.querySelectorAll('.workflow-node').forEach(node => {
            this.makeDraggable(node);
        });

        // Port Interactions
        document.querySelectorAll('.node-port').forEach(port => {
            port.addEventListener('mousedown', (e) => this.startConnection(e));
        });

        // Global Mouse Events
        document.addEventListener('mousemove', (e) => this.onMouseMove(e));
        document.addEventListener('mouseup', (e) => this.onMouseUp(e));

        // Canvas Deselection
        this.container.addEventListener('mousedown', (e) => {
            if (e.target === this.container || e.target === this.svg) {
                this.deselectConnection();
            }
        });

        // Keyboard Events (Deletion)
        document.addEventListener('keydown', (e) => {
            if ((e.key === 'Delete' || e.key === 'Backspace') && this.selectedConnection) {
                this.deleteConnection(this.selectedConnection);
            }
        });
    }

    makeDraggable(node) {
        const header = node.querySelector('.node-drag-handle') || node;

        header.addEventListener('mousedown', (e) => {
            if (e.target.classList.contains('node-port')) return; // Ignore if clicking port

            this.draggedNode = node;
            const rect = node.getBoundingClientRect();

            // Calculate offset relative to the node's top-left corner
            this.offset = {
                x: e.clientX - rect.left,
                y: e.clientY - rect.top
            };

            // Add dragging class for visual feedback
            node.classList.add('dragging');
            node.style.zIndex = 1000;
        });
    }

    onMouseMove(e) {
        if (this.draggedNode) {
            e.preventDefault();
            this.updateNodePosition(e);
            this.updateRelatedConnections(this.draggedNode);
        } else if (this.activePort) {
            e.preventDefault();
            this.updateTempConnection(e);
        }
    }

    onMouseUp(e) {
        if (this.draggedNode) {
            this.draggedNode.classList.remove('dragging');
            this.draggedNode.style.zIndex = '';
            this.draggedNode = null;
        }

        if (this.activePort) {
            this.endConnection(e);
        }
    }

    updateNodePosition(e) {
        const containerRect = this.container.getBoundingClientRect();
        let left = e.clientX - containerRect.left - this.offset.x;
        let top = e.clientY - containerRect.top - this.offset.y;

        // Grid snapping (optional, e.g., 20px grid)
        // left = Math.round(left / 20) * 20;
        // top = Math.round(top / 20) * 20;

        this.draggedNode.style.left = `${left}px`;
        this.draggedNode.style.top = `${top}px`;
    }

    // --- Connections Logic ---

    updateRelatedConnections(node) {
        const nodeId = node.id;

        // Update outgoing connections
        this.connections.filter(c => c.fromNode === nodeId).forEach(c => {
            this.updatePathD(c.path, this.getPortPosition(node, 'output'), this.getPortPosition(document.getElementById(c.toNode), 'input'));
        });

        // Update incoming connections
        this.connections.filter(c => c.toNode === nodeId).forEach(c => {
            this.updatePathD(c.path, this.getPortPosition(document.getElementById(c.fromNode), 'output'), this.getPortPosition(node, 'input'));
        });
    }

    startConnection(e) {
        e.stopPropagation();
        const port = e.target;
        if (port.classList.contains('input')) return; // Only drag from output ports

        this.activePort = port;
        const startPos = this.getPortPositionFromElement(port);

        // Create temp path
        this.tempPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
        this.tempPath.setAttribute("stroke", "#135bec");
        this.tempPath.setAttribute("stroke-width", "2");
        this.tempPath.setAttribute("fill", "none");
        this.tempPath.setAttribute("stroke-dasharray", "5,5");

        // Initial path
        const d = `M ${startPos.x} ${startPos.y} L ${startPos.x} ${startPos.y}`;
        this.tempPath.setAttribute("d", d);

        this.svg.appendChild(this.tempPath);
    }

    updateTempConnection(e) {
        const startPos = this.getPortPositionFromElement(this.activePort);
        const containerRect = this.container.getBoundingClientRect();

        const endX = e.clientX - containerRect.left;
        const endY = e.clientY - containerRect.top;

        this.updatePathD(this.tempPath, startPos, { x: endX, y: endY });
    }

    endConnection(e) {
        const target = document.elementFromPoint(e.clientX, e.clientY);

        if (target && target.classList.contains('node-port') && target.classList.contains('input')) {
            // Valid connection
            const fromNode = this.activePort.closest('.workflow-node');
            const toNode = target.closest('.workflow-node');

            this.createConnection(fromNode.id, toNode.id);
        }

        // Cleanup
        if (this.tempPath) {
            this.tempPath.remove();
            this.tempPath = null;
        }
        this.activePort = null;
    }

    createConnection(fromNodeId, toNodeId) {
        // Prevent duplicates
        if (this.connections.some(c => c.fromNode === fromNodeId && c.toNode === toNodeId)) return;

        const fromNode = document.getElementById(fromNodeId);
        const toNode = document.getElementById(toNodeId);

        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("stroke", "#cfd7e7"); // Default color
        path.setAttribute("stroke-width", "2");
        path.setAttribute("fill", "none");
        path.setAttribute("pointer-events", "stroke"); // Important for clicking thin lines

        // Add click listener for selection
        path.addEventListener('click', (e) => {
            e.stopPropagation();
            this.selectConnection(connection);
        });

        // Add to SVG and list
        this.svg.insertBefore(path, this.svg.firstChild); // Behind nodes

        const connection = {
            id: `${fromNodeId}-${toNodeId}`,
            fromNode: fromNodeId,
            toNode: toNodeId,
            path: path
        };

        this.connections.push(connection);
        this.updateRelatedConnections(fromNode); // Initial draw
    }

    loadConnectionsFromDOM() {
        // Parse existing SVG paths if they have data-attributes
        // This relies on HTML having data-from="node-1" data-to="node-2"
        document.querySelectorAll('path[data-from]').forEach(path => {
            path.setAttribute("pointer-events", "all"); // Make sure existing paths are clickable

            const connection = {
                id: path.id || Math.random().toString(36),
                fromNode: path.dataset.from,
                toNode: path.dataset.to,
                path: path
            };

            // Add click listener
            path.addEventListener('click', (e) => {
                e.stopPropagation();
                this.selectConnection(connection);
            });

            this.connections.push(connection);
            // Perform initial update to ensure alignment
            const fromNode = document.getElementById(path.dataset.from);
            if (fromNode) this.updateRelatedConnections(fromNode);
        });
    }

    // --- Selection & Deletion ---

    selectConnection(connection) {
        this.deselectConnection();
        this.selectedConnection = connection;
        connection.path.classList.add('selected');
    }

    deselectConnection() {
        if (this.selectedConnection) {
            this.selectedConnection.path.classList.remove('selected');
            this.selectedConnection = null;
        }
    }

    deleteConnection(connection) {
        connection.path.remove();
        this.connections = this.connections.filter(c => c !== connection);
        this.selectedConnection = null;
    }

    // --- Helpers ---

    getPortPosition(node, type) {
        const port = node.querySelector(`.node-port.${type}`);
        return this.getPortPositionFromElement(port);
    }

    getPortPositionFromElement(port) {
        const rect = port.getBoundingClientRect();
        const containerRect = this.container.getBoundingClientRect();
        return {
            x: rect.left + rect.width / 2 - containerRect.left,
            y: rect.top + rect.height / 2 - containerRect.top
        };
    }

    updatePathD(path, start, end) {
        // Bezier curve magic
        const curvature = 0.5;
        const hx1 = start.x + Math.abs(end.x - start.x) * curvature;
        const hx2 = end.x - Math.abs(end.x - start.x) * curvature;

        // For simple left-to-right flows, we can just use fixed control point offsets
        // const delta = 50; 
        // const d = `M ${start.x} ${start.y} C ${start.x + delta} ${start.y}, ${end.x - delta} ${end.y}, ${end.x} ${end.y}`;

        // Using midpoint strategy
        const d = `M ${start.x} ${start.y} C ${start.x + 50} ${start.y}, ${end.x - 50} ${end.y}, ${end.x} ${end.y}`;

        path.setAttribute("d", d);
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    window.workflowEditor = new WorkflowEditor();
});
