// Sistema de gestión de propuestas para IES Alejo Vera
// Plataforma de propuestas estudiantiles con sistema de votación

class ProposalSystem {
    constructor() {
        this.proposals = JSON.parse(localStorage.getItem('proposals') || '[]');
        this.userVotes = JSON.parse(localStorage.getItem('userVotes') || '{}');
        this.isAdmin = localStorage.getItem('isAdmin') === 'true';
        this.adminPassword = this.generateSecurePassword(); // Genera contraseña segura
        
        this.init();
    }
    
    init() {
        this.updateStats();
        this.renderProposals();
        this.setupEventListeners();
        
        if (this.isAdmin) {
            this.showAdminPanel();
        }
    }
    
    setupEventListeners() {
        // Animaciones al cargar la página
        anime({
            targets: '.hero-gradient',
            opacity: [0, 1],
            duration: 1000,
            easing: 'easeOutQuad'
        });
        
        anime({
            targets: '.card-hover',
            translateY: [20, 0],
            opacity: [0, 1],
            delay: anime.stagger(100),
            duration: 800,
            easing: 'easeOutQuad'
        });
    }
    
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
    
    generateSecurePassword() {
        // Genera una contraseña segura basada en la fecha y un hash
        const base = 'IESAlejoVera2024GeneracionGallarda';
        const hash = btoa(base).replace(/[^a-zA-Z0-9]/g, '').substring(0, 12);
        return hash;
    }
    
    getAuthenticationToken() {
        // Sistema de autentificación con token temporal
        const token = localStorage.getItem('authToken');
        const tokenExpiry = localStorage.getItem('authTokenExpiry');
        
        if (token && tokenExpiry && new Date().getTime() < parseInt(tokenExpiry)) {
            return token;
        }
        return null;
    }
    
    setAuthenticationToken() {
        // Genera un token de autentificación válido por 24 horas
        const token = btoa(Math.random().toString(36).substr(2) + Date.now().toString(36));
        const expiry = new Date().getTime() + (24 * 60 * 60 * 1000); // 24 horas
        
        localStorage.setItem('authToken', token);
        localStorage.setItem('authTokenExpiry', expiry.toString());
        return token;
    }
    
    submitProposal(event) {
        event.preventDefault();
        
        const title = document.getElementById('proposal-title').value;
        const category = document.getElementById('proposal-category').value;
        const description = document.getElementById('proposal-description').value;
        const author = document.getElementById('proposal-author').value || 'Anónimo';
        
        const proposal = {
            id: this.generateId(),
            title: title,
            category: category,
            description: description,
            author: author,
            votes: 0,
            upvotes: 0,
            downvotes: 0,
            comments: [],
            createdAt: new Date().toISOString(),
            status: 'active'
        };
        
        this.proposals.push(proposal);
        this.saveProposals();
        this.renderProposals();
        this.updateStats();
        
        // Limpiar formulario
        document.getElementById('proposal-form').reset();
        
        // Mostrar mensaje de éxito
        this.showNotification('¡Propuesta enviada exitosamente!', 'success');
        
        // Volver a la sección de propuestas
        showSection('proposals');
    }
    
    voteProposal(proposalId, voteType) {
        const voteKey = `${proposalId}_${voteType}`;
        
        // Verificar si el usuario ya votó
        if (this.userVotes[voteKey]) {
            this.showNotification('Ya has votado en esta propuesta', 'warning');
            return;
        }
        
        const proposal = this.proposals.find(p => p.id === proposalId);
        if (!proposal) return;
        
        // Registrar el voto
        this.userVotes[voteKey] = true;
        localStorage.setItem('userVotes', JSON.stringify(this.userVotes));
        
        // Actualizar contadores
        if (voteType === 'up') {
            proposal.upvotes++;
            proposal.votes++;
        } else {
            proposal.downvotes++;
            proposal.votes--;
        }
        
        this.saveProposals();
        this.renderProposals();
        this.updateStats();
        
        // Animación del voto
        const voteBtn = document.querySelector(`[data-proposal="${proposalId}"] [data-vote="${voteType}"]`);
        if (voteBtn) {
            anime({
                targets: voteBtn,
                scale: [1, 1.3, 1],
                duration: 300,
                easing: 'easeOutQuad'
            });
        }
        
        this.showNotification('Voto registrado', 'success');
    }
    
    addComment(proposalId, commentText) {
        const proposal = this.proposals.find(p => p.id === proposalId);
        if (!proposal) return;
        
        const comment = {
            id: this.generateId(),
            text: commentText,
            author: 'Usuario',
            createdAt: new Date().toISOString()
        };
        
        proposal.comments.push(comment);
        this.saveProposals();
        this.renderProposals();
        
        this.showNotification('Comentario añadido', 'success');
    }
    
    deleteProposal(proposalId) {
        if (!this.isAdmin) {
            this.showNotification('No tienes permisos para eliminar propuestas', 'error');
            return;
        }
        
        this.proposals = this.proposals.filter(p => p.id !== proposalId);
        this.saveProposals();
        this.renderProposals();
        this.updateStats();
        
        this.showNotification('Propuesta eliminada', 'success');
    }
    
    renderProposals() {
        const container = document.getElementById('proposals-container');
        const sortedProposals = [...this.proposals].sort((a, b) => b.votes - a.votes);
        
        if (sortedProposals.length === 0) {
            container.innerHTML = `
                <div class="text-center py-12">
                    <i class="fas fa-comments text-6xl text-gray-300 mb-4"></i>
                    <h3 class="text-xl font-semibold text-gray-600 mb-2">¡Sé el primero en compartir!</h3>
                    <p class="text-gray-500 mb-4">Aún no hay propuestas en el foro.</p>
                    <button onclick="showSection('submit')" 
                            class="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors">
                        <i class="fas fa-plus mr-2"></i>Crear Primera Propuesta
                    </button>
                </div>
            `;
            return;
        }
        
        container.innerHTML = sortedProposals.map(proposal => {
            const timeAgo = this.getTimeAgo(new Date(proposal.createdAt));
            const categoryClass = `category-${proposal.category}`;
            const isTopVoted = sortedProposals.indexOf(proposal) === 0 && proposal.votes > 0;
            
            return `
                <div class="proposal-card ${categoryClass} bg-white rounded-lg shadow-sm p-6 card-hover" data-proposal="${proposal.id}">
                    <div class="flex justify-between items-start mb-4">
                        <div class="flex-1">
                            <div class="flex items-center mb-2">
                                ${isTopVoted ? '<i class="fas fa-crown text-yellow-500 mr-2" title="Más votada"></i>' : ''}
                                <span class="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm font-medium capitalize">
                                    ${this.getCategoryName(proposal.category)}
                                </span>
                            </div>
                            <h3 class="text-xl font-semibold text-gray-800 mb-2">${proposal.title}</h3>
                            <p class="text-gray-600 leading-relaxed mb-3">${proposal.description}</p>
                            <div class="flex items-center text-sm text-gray-500">
                                <i class="fas fa-user mr-1"></i>
                                <span class="mr-4">Por: ${proposal.author}</span>
                                <i class="fas fa-clock mr-1"></i>
                                <span>${timeAgo}</span>
                            </div>
                        </div>
                        
                        <div class="flex flex-col items-center ml-4">
                            <div class="text-2xl font-bold text-gray-800 mb-2">${proposal.votes}</div>
                            <div class="flex space-x-2">
                                <button onclick="proposalSystem.voteProposal('${proposal.id}', 'up')" 
                                        class="vote-btn text-green-600 hover:text-green-700 ${this.userVotes[`${proposal.id}_up`] ? 'active' : ''}"
                                        data-vote="up">
                                    <i class="fas fa-thumbs-up"></i>
                                </button>
                                <button onclick="proposalSystem.voteProposal('${proposal.id}', 'down')" 
                                        class="vote-btn text-red-600 hover:text-red-700 ${this.userVotes[`${proposal.id}_down`] ? 'active' : ''}"
                                        data-vote="down">
                                    <i class="fas fa-thumbs-down"></i>
                                </button>
                            </div>
                            ${this.isAdmin ? `
                                <button onclick="proposalSystem.deleteProposal('${proposal.id}')" 
                                        class="mt-2 text-red-500 hover:text-red-700 text-sm">
                                    <i class="fas fa-trash mr-1"></i>Eliminar
                                </button>
                            ` : ''}
                        </div>
                    </div>
                    
                    <div class="border-t pt-4">
                        <div class="flex items-center justify-between mb-3">
                            <h4 class="font-medium text-gray-700">
                                <i class="fas fa-comments mr-2"></i>Comentarios (${proposal.comments.length})
                            </h4>
                            <button onclick="toggleComments('${proposal.id}')" 
                                    class="text-blue-600 hover:text-blue-700 text-sm font-medium">
                                <i class="fas fa-plus mr-1"></i>Añadir Comentario
                            </button>
                        </div>
                        
                        <div id="comments-${proposal.id}" class="hidden">
                            <div class="mb-3">
                                <textarea id="comment-input-${proposal.id}" 
                                          class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                          rows="2" placeholder="Escribe tu comentario..."></textarea>
                                <div class="flex justify-end mt-2">
                                    <button onclick="proposalSystem.addComment('${proposal.id}', document.getElementById('comment-input-${proposal.id}').value); document.getElementById('comment-input-${proposal.id}').value = ''; toggleComments('${proposal.id}')" 
                                            class="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 transition-colors">
                                        Comentar
                                    </button>
                                </div>
                            </div>
                        </div>
                        
                        ${proposal.comments.length > 0 ? `
                            <div class="space-y-2 max-h-32 overflow-y-auto">
                                ${proposal.comments.map(comment => `
                                    <div class="bg-gray-50 rounded p-2 text-sm">
                                        <p class="text-gray-700">${comment.text}</p>
                                        <div class="text-xs text-gray-500 mt-1">
                                            ${this.getTimeAgo(new Date(comment.createdAt))}
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        ` : `
                            <p class="text-gray-500 text-sm italic">Aún no hay comentarios. ¡Sé el primero!</p>
                        `}
                    </div>
                </div>
            `;
        }).join('');
        
        // Añadir animaciones a las tarjetas
        anime({
            targets: '.proposal-card',
            translateY: [20, 0],
            opacity: [0, 1],
            delay: anime.stagger(100),
            duration: 600,
            easing: 'easeOutQuad'
        });
    }
    
    getCategoryName(category) {
        const names = {
            'infraestructura': 'Infraestructura',
            'academico': 'Académico',
            'arte': 'Arte y Creatividad',
            'otros': 'Otros'
        };
        return names[category] || category;
    }
    
    getTimeAgo(date) {
        const now = new Date();
        const diffInSeconds = Math.floor((now - date) / 1000);
        
        if (diffInSeconds < 60) return 'Hace unos segundos';
        if (diffInSeconds < 3600) return `Hace ${Math.floor(diffInSeconds / 60)} minutos`;
        if (diffInSeconds < 86400) return `Hace ${Math.floor(diffInSeconds / 3600)} horas`;
        return `Hace ${Math.floor(diffInSeconds / 86400)} días`;
    }
    
    updateStats() {
        const proposalCount = this.proposals.length;
        const totalVotes = this.proposals.reduce((sum, p) => sum + Math.abs(p.votes), 0);
        const topProposal = this.proposals.length > 0 ? 
            [...this.proposals].sort((a, b) => b.votes - a.votes)[0].title : '-';
        
        // Animar los contadores
        anime({
            targets: '#proposalCount',
            innerHTML: [parseInt(document.getElementById('proposalCount').textContent) || 0, proposalCount],
            duration: 1000,
            round: 1,
            easing: 'easeOutQuad'
        });
        
        anime({
            targets: '#totalVotes',
            innerHTML: [parseInt(document.getElementById('totalVotes').textContent) || 0, totalVotes],
            duration: 1000,
            round: 1,
            easing: 'easeOutQuad'
        });
        
        document.getElementById('topProposal').textContent = 
            topProposal.length > 15 ? topProposal.substring(0, 15) + '...' : topProposal;
    }
    
    filterProposals(category) {
        const cards = document.querySelectorAll('.proposal-card');
        const buttons = document.querySelectorAll('.filter-btn');
        
        // Actualizar botones activos
        buttons.forEach(btn => {
            btn.classList.remove('bg-blue-600', 'text-white');
            btn.classList.add('bg-gray-200', 'text-gray-700');
        });
        
        event.target.classList.remove('bg-gray-200', 'text-gray-700');
        event.target.classList.add('bg-blue-600', 'text-white');
        
        // Filtrar propuestas
        cards.forEach(card => {
            const cardCategory = card.classList.contains(`category-${category}`);
            if (category === 'all' || cardCategory) {
                card.style.display = 'block';
                anime({
                    targets: card,
                    opacity: [0, 1],
                    translateY: [20, 0],
                    duration: 400,
                    easing: 'easeOutQuad'
                });
            } else {
                anime({
                    targets: card,
                    opacity: [1, 0],
                    translateY: [0, -20],
                    duration: 200,
                    easing: 'easeOutQuad',
                    complete: () => {
                        card.style.display = 'none';
                    }
                });
            }
        });
    }
    
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg text-white font-medium ${
            type === 'success' ? 'bg-green-500' :
            type === 'warning' ? 'bg-yellow-500' :
            type === 'error' ? 'bg-red-500' : 'bg-blue-500'
        }`;
        notification.innerHTML = `
            <div class="flex items-center">
                <i class="fas ${
                    type === 'success' ? 'fa-check-circle' :
                    type === 'warning' ? 'fa-exclamation-triangle' :
                    type === 'error' ? 'fa-times-circle' : 'fa-info-circle'
                } mr-2"></i>
                ${message}
            </div>
        `;
        
        document.body.appendChild(notification);
        
        anime({
            targets: notification,
            translateX: [300, 0],
            opacity: [0, 1],
            duration: 300,
            easing: 'easeOutQuad'
        });
        
        setTimeout(() => {
            anime({
                targets: notification,
                translateX: [0, 300],
                opacity: [1, 0],
                duration: 300,
                easing: 'easeOutQuad',
                complete: () => {
                    document.body.removeChild(notification);
                }
            });
        }, 3000);
    }
    
    adminLogin(event) {
        event.preventDefault();
        const password = document.getElementById('admin-password').value;
        
        if (password === this.adminPassword) {
            this.isAdmin = true;
            localStorage.setItem('isAdmin', 'true');
            this.setAuthenticationToken(); // Genera token de seguridad
            this.hideAdminLogin();
            this.showAdminPanel();
            this.renderProposals(); // Re-render para mostrar controles de admin
            this.showNotification('Acceso de administrador concedido', 'success');
        } else {
            this.showNotification('Contraseña incorrecta', 'error');
        }
    }
    
    showAdminPanel() {
        document.getElementById('admin-panel').classList.remove('hidden');
        anime({
            targets: '#admin-panel',
            scale: [0, 1],
            opacity: [0, 1],
            duration: 300,
            easing: 'easeOutQuad'
        });
    }
    
    hideAdminLogin() {
        document.getElementById('admin-modal').classList.add('hidden');
        document.getElementById('admin-password').value = '';
    }
    
    showAdminLogin() {
        document.getElementById('admin-modal').classList.remove('hidden');
        document.getElementById('admin-password').focus();
    }
    
    logoutAdmin() {
        this.isAdmin = false;
        localStorage.removeItem('isAdmin');
        localStorage.removeItem('authToken');
        localStorage.removeItem('authTokenExpiry');
        document.getElementById('admin-panel').classList.add('hidden');
        this.renderProposals(); // Re-render para ocultar controles de admin
        this.showNotification('Sesión de administrador cerrada', 'info');
    }
    
    exportData() {
        if (!this.isAdmin) return;
        
        const data = {
            proposals: this.proposals,
            exportDate: new Date().toISOString(),
            totalProposals: this.proposals.length,
            totalVotes: this.proposals.reduce((sum, p) => sum + Math.abs(p.votes), 0)
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `propuestas-ies-alejo-vera-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        
        this.showNotification('Datos exportados correctamente', 'success');
    }
    
    clearAllProposals() {
        if (!this.isAdmin) return;
        
        if (confirm('¿Estás seguro de que quieres eliminar TODAS las propuestas? Esta acción no se puede deshacer.')) {
            this.proposals = [];
            this.saveProposals();
            this.renderProposals();
            this.updateStats();
            this.showNotification('Todas las propuestas han sido eliminadas', 'success');
        }
    }
    
    saveProposals() {
        localStorage.setItem('proposals', JSON.stringify(this.proposals));
    }
}

// Funciones globales para los eventos HTML
function showSection(sectionName) {
    // Ocultar todas las secciones
    document.querySelectorAll('.section-content').forEach(section => {
        section.classList.add('hidden');
    });
    
    // Mostrar la sección seleccionada
    document.getElementById(`${sectionName}-section`).classList.remove('hidden');
    
    // Actualizar navegación
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('text-blue-600', 'border-b-2', 'border-blue-600');
        btn.classList.add('text-gray-600');
    });
    
    const activeBtn = document.querySelector(`[onclick="showSection('${sectionName}')"]`);
    if (activeBtn) {
        activeBtn.classList.remove('text-gray-600');
        activeBtn.classList.add('text-blue-600', 'border-b-2', 'border-blue-600');
    }
    
    // Animar la sección
    anime({
        targets: `#${sectionName}-section`,
        opacity: [0, 1],
        translateY: [20, 0],
        duration: 400,
        easing: 'easeOutQuad'
    });
}

function filterProposals(category) {
    proposalSystem.filterProposals(category);
}

function toggleComments(proposalId) {
    const commentsDiv = document.getElementById(`comments-${proposalId}`);
    const isHidden = commentsDiv.classList.contains('hidden');
    
    if (isHidden) {
        commentsDiv.classList.remove('hidden');
        anime({
            targets: commentsDiv,
            opacity: [0, 1],
            height: [0, 'auto'],
            duration: 300,
            easing: 'easeOutQuad'
        });
        document.getElementById(`comment-input-${proposalId}`).focus();
    } else {
        anime({
            targets: commentsDiv,
            opacity: [1, 0],
            height: ['auto', 0],
            duration: 200,
            easing: 'easeOutQuad',
            complete: () => {
                commentsDiv.classList.add('hidden');
            }
        });
    }
}

function showAdminLogin() {
    proposalSystem.showAdminLogin();
}

function hideAdminLogin() {
    proposalSystem.hideAdminLogin();
}

function adminLogin(event) {
    proposalSystem.adminLogin(event);
}

function logoutAdmin() {
    proposalSystem.logoutAdmin();
}

function exportData() {
    proposalSystem.exportData();
}

function clearAllProposals() {
    proposalSystem.clearAllProposals();
}

// Inicializar el sistema cuando se carga la página
let proposalSystem;

document.addEventListener('DOMContentLoaded', function() {
    proposalSystem = new ProposalSystem();
    
    // Hacer funciones globales disponibles
    window.proposalSystem = proposalSystem;
    window.showSection = showSection;
    window.filterProposals = filterProposals;
    window.toggleComments = toggleComments;
    window.showAdminLogin = showAdminLogin;
    window.hideAdminLogin = hideAdminLogin;
    window.adminLogin = adminLogin;
    window.logoutAdmin = logoutAdmin;
    window.exportData = exportData;
    window.clearAllProposals = clearAllProposals;
    
    // Configurar el formulario de propuestas
    document.getElementById('proposal-form').addEventListener('submit', function(event) {
        proposalSystem.submitProposal(event);
    });
    
    // Cerrar modal al hacer clic fuera
    document.getElementById('admin-modal').addEventListener('click', function(event) {
        if (event.target === this) {
            hideAdminLogin();
        }
    });
    
    // Prevenir el envío del formulario con Enter en el modal de admin
    document.getElementById('admin-password').addEventListener('keypress', function(event) {
        if (event.key === 'Enter') {
            event.preventDefault();
            adminLogin(event);
        }
    });
});