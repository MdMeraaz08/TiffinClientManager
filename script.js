/*
 * TIFFIN CENTRE MANAGER - Main JavaScript File
 *
 * SUPABASE CONFIGURATION:
 * 1. Set USE_SUPABASE to true when ready to use Supabase
 * 2. Paste your Supabase URL and anon key below
 * 3. Uncomment the Supabase CDN script tag in index.html
 * 4. Make sure to run the SQL migrations in your Supabase project (see README.md)
 */

const USE_SUPABASE = false;

const SUPABASE_URL = '/* paste your Supabase project URL here */';
const SUPABASE_ANON_KEY = '/* paste your Supabase anon/public key here */';

let supabase = null;

const DEFAULT_PRICING = {
    '1-time': 50,
    '2-time': 90
};

let clients = [];
let transactions = [];
let absences = [];
let pricing = { ...DEFAULT_PRICING };

function generateId() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

function formatDate(date) {
    if (!date) return '';
    const d = new Date(date);
    return d.toISOString().split('T')[0];
}

function formatCurrency(amount) {
    return `₹${parseFloat(amount).toFixed(2)}`;
}

function showToast(message, duration = 3000) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, duration);
}

function initSupabase() {
    if (!USE_SUPABASE) {
        console.log('Running in LOCAL mode with sample data');
        loadSampleData();
        return;
    }

    if (typeof supabase === 'undefined' || !window.supabase) {
        console.error('Supabase library not loaded. Make sure to include the CDN script in index.html');
        return;
    }

    try {
        supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        console.log('Supabase initialized successfully');
        loadDataFromSupabase();
        setupRealtimeListeners();
    } catch (error) {
        console.error('Failed to initialize Supabase:', error);
        showToast('Error connecting to database');
    }
}

function loadSampleData() {
    clients = [
        {
            id: generateId(),
            name: 'Rahul Sharma',
            type: 'monthly',
            sub_type: '2-time',
            price_per_tiffin: null,
            notes: 'Prefers less spicy food',
            created_at: new Date().toISOString()
        },
        {
            id: generateId(),
            name: 'Priya Patel',
            type: 'monthly',
            sub_type: '1-time',
            price_per_tiffin: 55,
            notes: 'Only lunch',
            created_at: new Date().toISOString()
        },
        {
            id: generateId(),
            name: 'Amit Kumar',
            type: 'daily',
            sub_type: '1-time',
            price_per_tiffin: null,
            notes: '',
            created_at: new Date().toISOString()
        },
        {
            id: generateId(),
            name: 'Sneha Reddy',
            type: 'daily',
            sub_type: '2-time',
            price_per_tiffin: null,
            notes: 'Vegetarian only',
            created_at: new Date().toISOString()
        }
    ];

    const today = formatDate(new Date());
    const yesterday = formatDate(new Date(Date.now() - 86400000));

    transactions = [
        {
            id: generateId(),
            client_id: clients[2].id,
            date: today,
            time: new Date().toISOString(),
            qty: 1,
            price_per_tiffin: 50,
            total: 50,
            created_at: new Date().toISOString()
        },
        {
            id: generateId(),
            client_id: clients[3].id,
            date: yesterday,
            time: new Date(Date.now() - 86400000).toISOString(),
            qty: 2,
            price_per_tiffin: 90,
            total: 180,
            created_at: new Date(Date.now() - 86400000).toISOString()
        }
    ];

    absences = [
        {
            id: generateId(),
            client_id: clients[0].id,
            date: yesterday,
            reason: 'Out of town',
            created_at: new Date().toISOString()
        }
    ];

    renderClients();
    updateQuickStats();
}

async function loadDataFromSupabase() {
    try {
        const [clientsRes, transactionsRes, absencesRes, pricingRes] = await Promise.all([
            supabase.from('clients').select('*'),
            supabase.from('transactions').select('*'),
            supabase.from('absences').select('*'),
            supabase.from('pricing').select('*')
        ]);

        if (clientsRes.error) throw clientsRes.error;
        if (transactionsRes.error) throw transactionsRes.error;
        if (absencesRes.error) throw absencesRes.error;
        if (pricingRes.error) throw pricingRes.error;

        clients = clientsRes.data || [];
        transactions = transactionsRes.data || [];
        absences = absencesRes.data || [];

        if (pricingRes.data && pricingRes.data.length > 0) {
            pricing = {};
            pricingRes.data.forEach(p => {
                pricing[p.id] = parseFloat(p.price);
            });
        }

        renderClients();
        updateQuickStats();
    } catch (error) {
        console.error('Error loading data from Supabase:', error);
        showToast('Error loading data from database');
    }
}

function setupRealtimeListeners() {
    if (!USE_SUPABASE || !supabase) return;

    supabase
        .channel('clients_channel')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'clients' }, (payload) => {
            console.log('Clients changed:', payload);
            loadDataFromSupabase();
        })
        .subscribe();

    supabase
        .channel('transactions_channel')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, (payload) => {
            console.log('Transactions changed:', payload);
            loadDataFromSupabase();
        })
        .subscribe();

    supabase
        .channel('absences_channel')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'absences' }, (payload) => {
            console.log('Absences changed:', payload);
            loadDataFromSupabase();
        })
        .subscribe();
}

async function addClient(clientObj) {
    if (USE_SUPABASE && supabase) {
        const { data, error } = await supabase
            .from('clients')
            .insert([clientObj])
            .select();

        if (error) throw error;
        return data[0];
    } else {
        const newClient = {
            ...clientObj,
            id: generateId(),
            created_at: new Date().toISOString()
        };
        clients.push(newClient);
        return newClient;
    }
}

async function updateClient(clientId, updates) {
    if (USE_SUPABASE && supabase) {
        const { data, error } = await supabase
            .from('clients')
            .update(updates)
            .eq('id', clientId)
            .select();

        if (error) throw error;
        return data[0];
    } else {
        const index = clients.findIndex(c => c.id === clientId);
        if (index !== -1) {
            clients[index] = { ...clients[index], ...updates };
            return clients[index];
        }
        return null;
    }
}

async function deleteClient(clientId, options = { preserveHistory: false }) {
    const confirmed = confirm('Are you sure you want to delete this client?');
    if (!confirmed) return false;

    if (!options.preserveHistory) {
        const confirmHistory = confirm('Do you also want to delete all history (transactions and absences) for this client?');
        options.preserveHistory = !confirmHistory;
    }

    if (USE_SUPABASE && supabase) {
        if (!options.preserveHistory) {
            await supabase.from('transactions').delete().eq('client_id', clientId);
            await supabase.from('absences').delete().eq('client_id', clientId);
        }

        const { error } = await supabase
            .from('clients')
            .delete()
            .eq('id', clientId);

        if (error) throw error;
    } else {
        if (!options.preserveHistory) {
            transactions = transactions.filter(t => t.client_id !== clientId);
            absences = absences.filter(a => a.client_id !== clientId);
        }

        clients = clients.filter(c => c.id !== clientId);
    }

    return true;
}

async function markAbsence(clientId, dateOrDates, reason = '') {
    const dates = Array.isArray(dateOrDates) ? dateOrDates : [dateOrDates];
    const absenceRecords = dates.map(date => ({
        client_id: clientId,
        date: formatDate(date),
        reason: reason,
        created_at: new Date().toISOString()
    }));

    if (USE_SUPABASE && supabase) {
        const { data, error } = await supabase
            .from('absences')
            .insert(absenceRecords)
            .select();

        if (error) throw error;
        return data;
    } else {
        const newAbsences = absenceRecords.map(record => ({
            ...record,
            id: generateId()
        }));
        absences.push(...newAbsences);
        return newAbsences;
    }
}

async function recordDailyTiffin(clientId, qty = 1) {
    const client = clients.find(c => c.id === clientId);
    if (!client) throw new Error('Client not found');

    const pricePerTiffin = client.price_per_tiffin || pricing[client.sub_type] || DEFAULT_PRICING[client.sub_type];
    const total = pricePerTiffin * qty;

    const transaction = {
        client_id: clientId,
        date: formatDate(new Date()),
        time: new Date().toISOString(),
        qty: qty,
        price_per_tiffin: pricePerTiffin,
        total: total,
        created_at: new Date().toISOString()
    };

    if (USE_SUPABASE && supabase) {
        const { data, error } = await supabase
            .from('transactions')
            .insert([transaction])
            .select();

        if (error) throw error;
        return data[0];
    } else {
        const newTransaction = {
            ...transaction,
            id: generateId()
        };
        transactions.push(newTransaction);
        return newTransaction;
    }
}

function getMonthlyTotals(year, month) {
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = `${year}-${String(month).padStart(2, '0')}-31`;

    const daysInMonth = new Date(year, month, 0).getDate();

    const monthTransactions = transactions.filter(t => t.date >= startDate && t.date <= endDate);
    const monthAbsences = absences.filter(a => a.date >= startDate && a.date <= endDate);

    const totals = clients.map(client => {
        const pricePerTiffin = client.price_per_tiffin || pricing[client.sub_type] || DEFAULT_PRICING[client.sub_type];
        const qty = client.sub_type === '2-time' ? 2 : 1;

        let total = 0;
        let daysServed = 0;
        let daysAbsent = 0;

        if (client.type === 'monthly') {
            daysAbsent = monthAbsences.filter(a => a.client_id === client.id).length;
            daysServed = daysInMonth - daysAbsent;
            total = daysServed * qty * pricePerTiffin;
        } else {
            const clientTransactions = monthTransactions.filter(t => t.client_id === client.id);
            total = clientTransactions.reduce((sum, t) => sum + parseFloat(t.total), 0);
            daysServed = clientTransactions.length;
        }

        return {
            clientId: client.id,
            clientName: client.name,
            type: client.type,
            subType: client.sub_type,
            daysServed,
            daysAbsent,
            total
        };
    });

    const summary = {
        totalRevenue: totals.reduce((sum, t) => sum + t.total, 0),
        totalClients: clients.length,
        monthlyClients: clients.filter(c => c.type === 'monthly').length,
        dailyClients: clients.filter(c => c.type === 'daily').length
    };

    return { totals, summary };
}

async function getClientHistory(clientId, fromDate = null, toDate = null) {
    let clientTransactions = transactions.filter(t => t.client_id === clientId);
    let clientAbsences = absences.filter(a => a.client_id === clientId);

    if (fromDate) {
        clientTransactions = clientTransactions.filter(t => t.date >= formatDate(fromDate));
        clientAbsences = clientAbsences.filter(a => a.date >= formatDate(fromDate));
    }

    if (toDate) {
        clientTransactions = clientTransactions.filter(t => t.date <= formatDate(toDate));
        clientAbsences = clientAbsences.filter(a => a.date <= formatDate(toDate));
    }

    clientTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
    clientAbsences.sort((a, b) => new Date(b.date) - new Date(a.date));

    return {
        transactions: clientTransactions,
        absences: clientAbsences
    };
}

async function clearClientHistory(clientId) {
    const confirmed = confirm('Are you sure you want to clear ALL history for this client? This action cannot be undone!');
    if (!confirmed) return false;

    const doubleConfirm = confirm('This will permanently delete all transactions and absences. Are you absolutely sure?');
    if (!doubleConfirm) return false;

    if (USE_SUPABASE && supabase) {
        await supabase.from('transactions').delete().eq('client_id', clientId);
        await supabase.from('absences').delete().eq('client_id', clientId);
    } else {
        transactions = transactions.filter(t => t.client_id !== clientId);
        absences = absences.filter(a => a.client_id !== clientId);
    }

    return true;
}

function renderClients() {
    const clientsList = document.getElementById('clientsList');
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const filterType = document.getElementById('filterType').value;

    let filteredClients = clients.filter(client => {
        const matchesSearch = client.name.toLowerCase().includes(searchTerm);
        const matchesFilter = filterType === 'all' || client.type === filterType;
        return matchesSearch && matchesFilter;
    });

    if (filteredClients.length === 0) {
        clientsList.innerHTML = `
            <div class="empty-state">
                <h3>No clients found</h3>
                <p>Add your first client to get started</p>
            </div>
        `;
        return;
    }

    clientsList.innerHTML = filteredClients.map(client => {
        const pricePerTiffin = client.price_per_tiffin || pricing[client.sub_type] || DEFAULT_PRICING[client.sub_type];

        return `
            <div class="client-card">
                <div class="client-header">
                    <div class="client-info">
                        <h3>${client.name}</h3>
                        <div class="client-badges">
                            <span class="badge badge-${client.type}">${client.type}</span>
                            <span class="badge badge-${client.sub_type}">${client.sub_type}</span>
                            <span class="badge">${formatCurrency(pricePerTiffin)}/tiffin</span>
                        </div>
                    </div>
                    <div class="client-actions">
                        ${client.type === 'monthly'
                            ? `<button class="btn btn-secondary btn-small" onclick="openAbsenceModal('${client.id}')">Mark Absence</button>`
                            : `<button class="btn btn-success btn-small" onclick="recordTiffin('${client.id}')">Record Tiffin</button>`
                        }
                        <button class="btn btn-secondary btn-small" onclick="openHistoryModal('${client.id}')">History</button>
                        <button class="btn btn-secondary btn-small" onclick="openInvoiceModal('${client.id}')">Invoice</button>
                        <button class="btn btn-secondary btn-small" onclick="editClient('${client.id}')">Edit</button>
                        <button class="btn btn-danger btn-small" onclick="removeClient('${client.id}')">Delete</button>
                    </div>
                </div>
                ${client.notes ? `<div class="client-notes">${client.notes}</div>` : ''}
            </div>
        `;
    }).join('');
}

function updateQuickStats() {
    const today = formatDate(new Date());
    const todayTransactions = transactions.filter(t => t.date === today);
    const servedToday = todayTransactions.reduce((sum, t) => sum + t.qty, 0);

    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    const { summary } = getMonthlyTotals(currentYear, currentMonth);

    document.getElementById('servedToday').textContent = servedToday;
    document.getElementById('expectedRevenue').textContent = formatCurrency(summary.totalRevenue);
}

function openClientModal(clientId = null) {
    const modal = document.getElementById('clientModal');
    const form = document.getElementById('clientForm');
    const modalTitle = document.getElementById('modalTitle');

    form.reset();

    if (clientId) {
        const client = clients.find(c => c.id === clientId);
        if (client) {
            modalTitle.textContent = 'Edit Client';
            document.getElementById('clientId').value = client.id;
            document.getElementById('clientName').value = client.name;
            document.getElementById('clientType').value = client.type;
            document.getElementById('clientSubType').value = client.sub_type;
            document.getElementById('clientPrice').value = client.price_per_tiffin || '';
            document.getElementById('clientNotes').value = client.notes || '';
        }
    } else {
        modalTitle.textContent = 'Add Client';
        document.getElementById('clientId').value = '';
    }

    modal.classList.add('active');
}

function closeClientModal() {
    document.getElementById('clientModal').classList.remove('active');
}

async function saveClient(e) {
    e.preventDefault();

    const clientId = document.getElementById('clientId').value;
    const clientData = {
        name: document.getElementById('clientName').value.trim(),
        type: document.getElementById('clientType').value,
        sub_type: document.getElementById('clientSubType').value,
        price_per_tiffin: document.getElementById('clientPrice').value ? parseFloat(document.getElementById('clientPrice').value) : null,
        notes: document.getElementById('clientNotes').value.trim()
    };

    try {
        if (clientId) {
            await updateClient(clientId, clientData);
            showToast('Client updated successfully');
        } else {
            await addClient(clientData);
            showToast('Client added successfully');
        }

        if (!USE_SUPABASE) {
            renderClients();
            updateQuickStats();
        }

        closeClientModal();
    } catch (error) {
        console.error('Error saving client:', error);
        showToast('Error saving client');
    }
}

function editClient(clientId) {
    openClientModal(clientId);
}

async function removeClient(clientId) {
    try {
        const deleted = await deleteClient(clientId);
        if (deleted) {
            if (!USE_SUPABASE) {
                renderClients();
                updateQuickStats();
            }
            showToast('Client deleted successfully');
        }
    } catch (error) {
        console.error('Error deleting client:', error);
        showToast('Error deleting client');
    }
}

function openAbsenceModal(clientId) {
    const modal = document.getElementById('absenceModal');
    const form = document.getElementById('absenceForm');

    form.reset();
    document.getElementById('absenceClientId').value = clientId;
    document.getElementById('absenceDate').value = formatDate(new Date());

    modal.classList.add('active');
}

function closeAbsenceModal() {
    document.getElementById('absenceModal').classList.remove('active');
}

async function saveAbsence(e) {
    e.preventDefault();

    const clientId = document.getElementById('absenceClientId').value;
    const startDate = document.getElementById('absenceDate').value;
    const endDate = document.getElementById('absenceEndDate').value;
    const reason = document.getElementById('absenceReason').value.trim();

    try {
        let dates = [startDate];

        if (endDate && endDate > startDate) {
            const start = new Date(startDate);
            const end = new Date(endDate);
            dates = [];

            for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
                dates.push(formatDate(new Date(d)));
            }
        }

        await markAbsence(clientId, dates, reason);

        if (!USE_SUPABASE) {
            updateQuickStats();
        }

        showToast(`Marked ${dates.length} day(s) as absent`);
        closeAbsenceModal();
    } catch (error) {
        console.error('Error marking absence:', error);
        showToast('Error marking absence');
    }
}

async function recordTiffin(clientId) {
    const client = clients.find(c => c.id === clientId);
    if (!client) return;

    const qty = client.sub_type === '2-time' ? 2 : 1;

    try {
        await recordDailyTiffin(clientId, qty);

        if (!USE_SUPABASE) {
            updateQuickStats();
        }

        showToast(`Tiffin recorded for ${client.name}`);
    } catch (error) {
        console.error('Error recording tiffin:', error);
        showToast('Error recording tiffin');
    }
}

async function openHistoryModal(clientId) {
    const client = clients.find(c => c.id === clientId);
    if (!client) return;

    const modal = document.getElementById('historyModal');
    document.getElementById('historyClientName').textContent = `${client.name} - History`;

    document.getElementById('historyFromDate').value = '';
    document.getElementById('historyToDate').value = '';

    currentHistoryClientId = clientId;

    await loadClientHistory(clientId);

    modal.classList.add('active');
}

let currentHistoryClientId = null;

async function loadClientHistory(clientId, fromDate = null, toDate = null) {
    const history = await getClientHistory(clientId, fromDate, toDate);
    const historyContent = document.getElementById('historyContent');

    if (history.transactions.length === 0 && history.absences.length === 0) {
        historyContent.innerHTML = '<div class="empty-state"><h3>No history found</h3></div>';
        return;
    }

    let html = '';

    if (history.transactions.length > 0) {
        html += `
            <div class="history-section">
                <h3>Transactions</h3>
                <table class="history-table">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Time</th>
                            <th>Quantity</th>
                            <th>Price/Tiffin</th>
                            <th>Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${history.transactions.map(t => `
                            <tr>
                                <td>${t.date}</td>
                                <td>${new Date(t.time).toLocaleTimeString()}</td>
                                <td>${t.qty}</td>
                                <td>${formatCurrency(t.price_per_tiffin)}</td>
                                <td>${formatCurrency(t.total)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                <p><strong>Total: ${formatCurrency(history.transactions.reduce((sum, t) => sum + parseFloat(t.total), 0))}</strong></p>
            </div>
        `;
    }

    if (history.absences.length > 0) {
        html += `
            <div class="history-section">
                <h3>Absences</h3>
                <table class="history-table">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Reason</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${history.absences.map(a => `
                            <tr>
                                <td>${a.date}</td>
                                <td>${a.reason || '-'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    historyContent.innerHTML = html;
}

function closeHistoryModal() {
    document.getElementById('historyModal').classList.remove('active');
    currentHistoryClientId = null;
}

async function filterHistory() {
    if (!currentHistoryClientId) return;

    const fromDate = document.getElementById('historyFromDate').value;
    const toDate = document.getElementById('historyToDate').value;

    await loadClientHistory(currentHistoryClientId, fromDate, toDate);
}

function exportHistoryCSV() {
    if (!currentHistoryClientId) return;

    const client = clients.find(c => c.id === currentHistoryClientId);
    if (!client) return;

    const fromDate = document.getElementById('historyFromDate').value;
    const toDate = document.getElementById('historyToDate').value;

    getClientHistory(currentHistoryClientId, fromDate, toDate).then(history => {
        let csv = `Client: ${client.name}\n\n`;

        csv += 'TRANSACTIONS\n';
        csv += 'Date,Time,Quantity,Price Per Tiffin,Total\n';
        history.transactions.forEach(t => {
            csv += `${t.date},${new Date(t.time).toLocaleTimeString()},${t.qty},${t.price_per_tiffin},${t.total}\n`;
        });

        csv += '\nABSENCES\n';
        csv += 'Date,Reason\n';
        history.absences.forEach(a => {
            csv += `${a.date},"${a.reason || '-'}"\n`;
        });

        downloadCSV(csv, `${client.name}_history.csv`);
        showToast('History exported');
    });
}

async function clearHistory() {
    if (!currentHistoryClientId) return;

    try {
        const cleared = await clearClientHistory(currentHistoryClientId);
        if (cleared) {
            await loadClientHistory(currentHistoryClientId);
            if (!USE_SUPABASE) {
                updateQuickStats();
            }
            showToast('History cleared successfully');
        }
    } catch (error) {
        console.error('Error clearing history:', error);
        showToast('Error clearing history');
    }
}

function openTodayModal() {
    const modal = document.getElementById('todayModal');
    const todayContent = document.getElementById('todayContent');

    const today = formatDate(new Date());
    const todayTransactions = transactions.filter(t => t.date === today);
    const todayAbsences = absences.filter(a => a.date === today);

    let html = '<div class="history-section"><h3>Tiffins Served Today</h3>';

    if (todayTransactions.length === 0) {
        html += '<p>No tiffins served yet today</p>';
    } else {
        html += '<table class="history-table"><thead><tr><th>Client</th><th>Time</th><th>Quantity</th><th>Total</th></tr></thead><tbody>';
        todayTransactions.forEach(t => {
            const client = clients.find(c => c.id === t.client_id);
            html += `
                <tr>
                    <td>${client ? client.name : 'Unknown'}</td>
                    <td>${new Date(t.time).toLocaleTimeString()}</td>
                    <td>${t.qty}</td>
                    <td>${formatCurrency(t.total)}</td>
                </tr>
            `;
        });
        html += '</tbody></table>';
        html += `<p><strong>Total: ${formatCurrency(todayTransactions.reduce((sum, t) => sum + parseFloat(t.total), 0))}</strong></p>`;
    }
    html += '</div>';

    html += '<div class="history-section"><h3>Absences Today</h3>';
    if (todayAbsences.length === 0) {
        html += '<p>No absences marked for today</p>';
    } else {
        html += '<table class="history-table"><thead><tr><th>Client</th><th>Reason</th></tr></thead><tbody>';
        todayAbsences.forEach(a => {
            const client = clients.find(c => c.id === a.client_id);
            html += `
                <tr>
                    <td>${client ? client.name : 'Unknown'}</td>
                    <td>${a.reason || '-'}</td>
                </tr>
            `;
        });
        html += '</tbody></table>';
    }
    html += '</div>';

    todayContent.innerHTML = html;
    modal.classList.add('active');
}

function closeTodayModal() {
    document.getElementById('todayModal').classList.remove('active');
}

function openInvoiceModal(clientId) {
    const client = clients.find(c => c.id === clientId);
    if (!client) return;

    const modal = document.getElementById('invoiceModal');
    const invoiceContent = document.getElementById('invoiceContent');

    const monthPicker = document.getElementById('monthPicker');
    const selectedMonth = monthPicker.value || formatDate(new Date()).substring(0, 7);
    const [year, month] = selectedMonth.split('-').map(Number);

    const daysInMonth = new Date(year, month, 0).getDate();
    const pricePerTiffin = client.price_per_tiffin || pricing[client.sub_type] || DEFAULT_PRICING[client.sub_type];
    const qty = client.sub_type === '2-time' ? 2 : 1;

    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = `${year}-${String(month).padStart(2, '0')}-${daysInMonth}`;

    const clientAbsences = absences.filter(a =>
        a.client_id === clientId && a.date >= startDate && a.date <= endDate
    );

    const clientTransactions = transactions.filter(t =>
        t.client_id === clientId && t.date >= startDate && t.date <= endDate
    );

    let total = 0;
    let daysServed = 0;

    if (client.type === 'monthly') {
        daysServed = daysInMonth - clientAbsences.length;
        total = daysServed * qty * pricePerTiffin;
    } else {
        total = clientTransactions.reduce((sum, t) => sum + parseFloat(t.total), 0);
        daysServed = clientTransactions.length;
    }

    let html = `
        <div class="invoice-header">
            <h3>Monthly Invoice</h3>
            <p>${client.name}</p>
            <p>${new Date(year, month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}</p>
        </div>
        <div class="invoice-details">
            <div class="invoice-row">
                <span>Client Type:</span>
                <span>${client.type} - ${client.sub_type}</span>
            </div>
            <div class="invoice-row">
                <span>Price Per Tiffin:</span>
                <span>${formatCurrency(pricePerTiffin)}</span>
            </div>
    `;

    if (client.type === 'monthly') {
        html += `
            <div class="invoice-row">
                <span>Days in Month:</span>
                <span>${daysInMonth}</span>
            </div>
            <div class="invoice-row">
                <span>Days Absent:</span>
                <span>${clientAbsences.length}</span>
            </div>
            <div class="invoice-row">
                <span>Days Served:</span>
                <span>${daysServed}</span>
            </div>
            <div class="invoice-row">
                <span>Tiffins Per Day:</span>
                <span>${qty}</span>
            </div>
        `;
    } else {
        html += `
            <div class="invoice-row">
                <span>Total Transactions:</span>
                <span>${clientTransactions.length}</span>
            </div>
        `;
    }

    html += `
            <div class="invoice-row invoice-total">
                <span>Total Amount:</span>
                <span>${formatCurrency(total)}</span>
            </div>
        </div>
    `;

    if (clientAbsences.length > 0) {
        html += `
            <div class="history-section">
                <h3>Absence Days</h3>
                <p>${clientAbsences.map(a => a.date).join(', ')}</p>
            </div>
        `;
    }

    invoiceContent.innerHTML = html;
    modal.classList.add('active');
}

function closeInvoiceModal() {
    document.getElementById('invoiceModal').classList.remove('active');
}

function printInvoice() {
    window.print();
}

function exportClientsCSV() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const filterType = document.getElementById('filterType').value;

    let filteredClients = clients.filter(client => {
        const matchesSearch = client.name.toLowerCase().includes(searchTerm);
        const matchesFilter = filterType === 'all' || client.type === filterType;
        return matchesSearch && matchesFilter;
    });

    let csv = 'Name,Type,Sub Type,Price Per Tiffin,Notes\n';
    filteredClients.forEach(client => {
        const price = client.price_per_tiffin || pricing[client.sub_type] || DEFAULT_PRICING[client.sub_type];
        csv += `"${client.name}",${client.type},${client.sub_type},${price},"${client.notes || ''}"\n`;
    });

    downloadCSV(csv, 'clients.csv');
    showToast('Clients exported');
}

function downloadCSV(content, filename) {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

document.addEventListener('DOMContentLoaded', () => {
    initSupabase();

    const now = new Date();
    document.getElementById('monthPicker').value = formatDate(now).substring(0, 7);

    document.getElementById('addClientBtn').addEventListener('click', () => openClientModal());
    document.getElementById('closeModalBtn').addEventListener('click', closeClientModal);
    document.getElementById('cancelBtn').addEventListener('click', closeClientModal);
    document.getElementById('clientForm').addEventListener('submit', saveClient);

    document.getElementById('closeAbsenceBtn').addEventListener('click', closeAbsenceModal);
    document.getElementById('cancelAbsenceBtn').addEventListener('click', closeAbsenceModal);
    document.getElementById('absenceForm').addEventListener('submit', saveAbsence);

    document.getElementById('closeHistoryBtn').addEventListener('click', closeHistoryModal);
    document.getElementById('filterHistoryBtn').addEventListener('click', filterHistory);
    document.getElementById('exportHistoryBtn').addEventListener('click', exportHistoryCSV);
    document.getElementById('clearHistoryBtn').addEventListener('click', clearHistory);

    document.getElementById('todayViewBtn').addEventListener('click', openTodayModal);
    document.getElementById('closeTodayBtn').addEventListener('click', closeTodayModal);

    document.getElementById('closeInvoiceBtn').addEventListener('click', closeInvoiceModal);
    document.getElementById('printInvoiceBtn').addEventListener('click', printInvoice);

    document.getElementById('searchInput').addEventListener('input', renderClients);
    document.getElementById('filterType').addEventListener('change', renderClients);
    document.getElementById('exportCSVBtn').addEventListener('click', exportClientsCSV);

    document.getElementById('monthPicker').addEventListener('change', updateQuickStats);

    window.onclick = (event) => {
        const modals = document.querySelectorAll('.modal');
        modals.forEach(modal => {
            if (event.target === modal) {
                modal.classList.remove('active');
            }
        });
    };
});
