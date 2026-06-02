// ========================================
// POWER GYM PRO - FULL SCRIPT
// Version: 2.0 Professional
// نظام إدارة صالات رياضية متكامل
// ========================================

// ========== DATA STRUCTURES ==========
let members = [];
let attendance = [];
let payments = [];
let workoutProgress = {};
let weightRecords = [];
let notifications = [];

// Pagination
let currentMemberPage = 1;
const membersPerPage = 10;

// Chart instances
let revenueChart, subscriptionChart, weightProgressChart;

// Timer variables
let timerInterval = null;
let timerSeconds = 0;
let timerRunning = false;

// Current selected member for progress
let currentProgressMemberId = null;

// QR Scanner
let html5QrCode;
let currentQrMemberId = null;

// Calendar
let currentCalendarDate = new Date();

// ========== DOM ELEMENTS ==========
const sidebar = document.getElementById('sidebar');
const menuToggle = document.getElementById('menuToggle');
const themeToggle = document.getElementById('themeToggleSidebar');
const navItems = document.querySelectorAll('.nav-item');
const pages = document.querySelectorAll('.page');
const pageTitle = document.getElementById('pageTitle');

// ========== LOCAL STORAGE - LOAD ==========
function loadData() {
    const savedMembers = localStorage.getItem('gym_members');
    const savedAttendance = localStorage.getItem('gym_attendance');
    const savedPayments = localStorage.getItem('gym_payments');
    const savedWorkout = localStorage.getItem('gym_workout_progress');
    const savedWeightRecords = localStorage.getItem('gym_weight_records');
    const savedNotifications = localStorage.getItem('gym_notifications');
    
    members = savedMembers ? JSON.parse(savedMembers) : getSampleMembers();
    attendance = savedAttendance ? JSON.parse(savedAttendance) : [];
    payments = savedPayments ? JSON.parse(savedPayments) : [];
    workoutProgress = savedWorkout ? JSON.parse(savedWorkout) : {};
    weightRecords = savedWeightRecords ? JSON.parse(savedWeightRecords) : [];
    notifications = savedNotifications ? JSON.parse(savedNotifications) : [];
    
    saveAllData();
}

// ========== SAMPLE DATA ==========
function getSampleMembers() {
    const today = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1);
    const expiredDate = new Date();
    expiredDate.setMonth(expiredDate.getMonth() - 1);
    
    return [
        { id: Date.now() + 1, name: 'أحمد محمد', phone: '01001234567', email: 'ahmed@example.com', plan: 'شهري', startDate: today.toISOString().split('T')[0], endDate: endDate.toISOString().split('T')[0], status: 'active' },
        { id: Date.now() + 2, name: 'سارة خالد', phone: '01007654321', email: 'sara@example.com', plan: '3 أشهر', startDate: '2025-01-01', endDate: '2025-04-01', status: 'active' },
        { id: Date.now() + 3, name: 'محمد علي', phone: '01005556677', email: 'mohamed@example.com', plan: 'شهري', startDate: '2025-02-01', endDate: expiredDate.toISOString().split('T')[0], status: 'expired' }
    ];
}

// ========== LOCAL STORAGE - SAVE ==========
function saveAllData() {
    localStorage.setItem('gym_members', JSON.stringify(members));
    localStorage.setItem('gym_attendance', JSON.stringify(attendance));
    localStorage.setItem('gym_payments', JSON.stringify(payments));
    localStorage.setItem('gym_workout_progress', JSON.stringify(workoutProgress));
    localStorage.setItem('gym_weight_records', JSON.stringify(weightRecords));
    localStorage.setItem('gym_notifications', JSON.stringify(notifications));
}

// ========== UPDATE EXPIRED SUBSCRIPTIONS ==========
function updateExpiredSubscriptions() {
    const today = new Date();
    let updated = false;
    
    members.forEach(member => {
        const endDate = new Date(member.endDate);
        if (endDate < today && member.status === 'active') {
            member.status = 'expired';
            updated = true;
            
            notifications.push({
                id: Date.now(),
                memberId: member.id,
                type: 'expired',
                message: `⚠️ اشتراك ${member.name} قد انتهى في ${member.endDate}`,
                date: new Date().toISOString(),
                read: false
            });
        }
    });
    
    if (updated) {
        saveAllData();
        updateDashboardStats();
        renderMembersTable();
        updateNotificationsList();
    }
}

// ========== DASHBOARD STATS ==========
function updateDashboardStats() {
    const totalMembers = members.length;
    const activeSubscriptions = members.filter(m => m.status === 'active').length;
    const expiredSubscriptions = members.filter(m => m.status === 'expired').length;
    
    const monthlyPayments = payments.filter(p => {
        const paymentDate = new Date(p.date);
        const now = new Date();
        return paymentDate.getMonth() === now.getMonth() && paymentDate.getFullYear() === now.getFullYear();
    });
    const monthlyRevenue = monthlyPayments.reduce((sum, p) => sum + p.amount, 0);
    
    const today = new Date().toISOString().split('T')[0];
    const todayAttendance = attendance.filter(a => a.date === today).length;
    
    const newMembersThisMonth = members.filter(m => {
        const startDate = new Date(m.startDate);
        const now = new Date();
        return startDate.getMonth() === now.getMonth() && startDate.getFullYear() === now.getFullYear();
    }).length;
    
    document.getElementById('totalMembers').innerText = totalMembers;
    document.getElementById('activeSubscriptions').innerText = activeSubscriptions;
    document.getElementById('monthlyRevenue').innerText = monthlyRevenue + ' ج';
    document.getElementById('expiredSubscriptions').innerText = expiredSubscriptions;
    document.getElementById('todayAttendanceStat').innerText = todayAttendance;
    document.getElementById('newMembersThisMonth').innerText = newMembersThisMonth;
    
    const monthlyTotals = {};
    payments.forEach(p => {
        const date = new Date(p.date);
        const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
        monthlyTotals[key] = (monthlyTotals[key] || 0) + p.amount;
    });
    const bestMonth = Object.entries(monthlyTotals).sort((a, b) => b[1] - a[1])[0];
    if (bestMonth) {
        const bestMonthElem = document.getElementById('bestMonth');
        if (bestMonthElem) bestMonthElem.innerHTML = bestMonth[0] + '<br><small>' + bestMonth[1] + ' ج</small>';
    }
    
    const recentMembers = [...members].reverse().slice(0, 5);
    const recentList = document.getElementById('recentMembersList');
    if (recentList) {
        recentList.innerHTML = recentMembers.map(m => `
            <tr>
                <td>${m.name}</td>
                <td>${m.phone}</td>
                <td>${m.plan}</td>
                <td>${m.startDate}</td>
            </tr>
        `).join('');
    }
    
    updateChartsData();
}

// ========== CHARTS ==========
function initCharts() {
    const revenueCtx = document.getElementById('revenueChart')?.getContext('2d');
    const subscriptionCtx = document.getElementById('subscriptionChart')?.getContext('2d');
    const progressCtx = document.getElementById('weightProgressChart')?.getContext('2d');
    
    if (revenueCtx) {
        revenueChart = new Chart(revenueCtx, {
            type: 'line',
            data: { labels: [], datasets: [{ label: 'الإيرادات (ج)', data: [], borderColor: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.1)', tension: 0.4, fill: true }] },
            options: { responsive: true, maintainAspectRatio: true, plugins: { legend: { labels: { color: getComputedStyle(document.body).getPropertyValue('--text-primary') } } } }
        });
    }
    
    if (subscriptionCtx) {
        subscriptionChart = new Chart(subscriptionCtx, {
            type: 'doughnut',
            data: { labels: ['شهري', '3 أشهر', '6 أشهر', 'سنوي'], datasets: [{ data: [0, 0, 0, 0], backgroundColor: ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'] }] },
            options: { responsive: true }
        });
    }
    
    if (progressCtx) {
        weightProgressChart = new Chart(progressCtx, {
            type: 'line',
            data: { labels: [], datasets: [{ label: 'الوزن (كجم)', data: [], borderColor: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.1)', tension: 0.4, fill: true }] },
            options: { responsive: true }
        });
    }
}

function updateChartsData() {
    if (!revenueChart) return;
    
    const months = [];
    const revenues = [];
    for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        months.push(date.toLocaleString('ar-EG', { month: 'long' }));
        
        const monthRevenue = payments.filter(p => {
            const pDate = new Date(p.date);
            return pDate.getMonth() === date.getMonth() && pDate.getFullYear() === date.getFullYear();
        }).reduce((sum, p) => sum + p.amount, 0);
        revenues.push(monthRevenue);
    }
    
    revenueChart.data.labels = months;
    revenueChart.data.datasets[0].data = revenues;
    revenueChart.update();
    
    if (subscriptionChart) {
        subscriptionChart.data.datasets[0].data = [
            members.filter(m => m.plan === 'شهري').length,
            members.filter(m => m.plan === '3 أشهر').length,
            members.filter(m => m.plan === '6 أشهر').length,
            members.filter(m => m.plan === 'سنوي').length
        ];
        subscriptionChart.update();
    }
}

// ========== ALERTS & NOTIFICATIONS ==========
function checkExpiringSubscriptions() {
    const expiringSoon = members.filter(m => {
        if (m.status !== 'active') return false;
        const endDate = new Date(m.endDate);
        const now = new Date();
        const daysLeft = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
        return daysLeft <= 7 && daysLeft > 0;
    });
    
    const badge = document.getElementById('notificationBadge');
    if (badge) badge.innerText = expiringSoon.length;
    
    const alertsSection = document.getElementById('alertsSection');
    if (alertsSection) {
        if (expiringSoon.length > 0) {
            alertsSection.innerHTML = `
                <div class="alert-card">
                    <div class="alert-content">
                        <i class="fas fa-exclamation-triangle"></i>
                        <span>⚠️ تنبيه: ${expiringSoon.length} اشتراكات ستنتهي خلال 7 أيام</span>
                    </div>
                    <button onclick="scrollToMembers()" class="btn-small">عرض الأعضاء</button>
                </div>
            `;
        } else {
            alertsSection.innerHTML = '';
        }
    }
    
    expiringSoon.forEach(m => {
        if (!notifications.some(n => n.memberId === m.id && n.type === 'expiring')) {
            notifications.push({
                id: Date.now(),
                memberId: m.id,
                type: 'expiring',
                message: `⚠️ اشتراك ${m.name} سينتهي في ${m.endDate}`,
                date: new Date().toISOString(),
                read: false
            });
        }
    });
    
    updateNotificationsList();
}

function updateNotificationsList() {
    const container = document.getElementById('notificationsList');
    if (!container) return;
    
    const unreadCount = notifications.filter(n => !n.read).length;
    const badge = document.getElementById('notificationBadge');
    if (badge) badge.innerText = unreadCount;
    
    if (notifications.length === 0) {
        container.innerHTML = '<div class="notification-item">لا توجد إشعارات</div>';
        return;
    }
    
    container.innerHTML = notifications.slice(0, 10).map(n => `
        <div class="notification-item ${!n.read ? 'unread' : ''}" onclick="markNotificationRead(${n.id})">
            ${n.message}
            <small style="display:block; font-size:0.7rem;">${new Date(n.date).toLocaleDateString('ar-EG')}</small>
        </div>
    `).join('');
}

function markNotificationRead(id) {
    const notif = notifications.find(n => n.id === id);
    if (notif) notif.read = true;
    saveAllData();
    updateNotificationsList();
}

function scrollToMembers() {
    const membersNav = document.querySelector('[data-page="members"]');
    if (membersNav) membersNav.click();
}

// ========== MEMBERS MANAGEMENT ==========
function renderMembersTable() {
    const searchTerm = document.getElementById('searchMember')?.value.toLowerCase() || '';
    const filterPlan = document.getElementById('filterPlan')?.value || 'all';
    const filterStatus = document.getElementById('filterStatus')?.value || 'all';
    
    let filtered = members.filter(m => {
        const matchSearch = m.name.toLowerCase().includes(searchTerm) || m.phone.includes(searchTerm);
        const matchPlan = filterPlan === 'all' || m.plan === filterPlan;
        const matchStatus = filterStatus === 'all' || m.status === filterStatus;
        return matchSearch && matchPlan && matchStatus;
    });
    
    const totalPages = Math.ceil(filtered.length / membersPerPage);
    const start = (currentMemberPage - 1) * membersPerPage;
    const paginated = filtered.slice(start, start + membersPerPage);
    
    const tbody = document.getElementById('membersList');
    if (!tbody) return;
    
    tbody.innerHTML = paginated.map(m => `
        <tr>
            <td>${m.name}</td>
            <td>${m.phone}</td>
            <td>${m.email || '-'}</td>
            <td>${m.plan}</td>
            <td>${m.startDate}</td>
            <td>${m.endDate}</td>
            <td><span class="status-badge ${m.status === 'active' ? 'status-active' : 'status-expired'}">${m.status === 'active' ? 'نشط' : 'منتهي'}</span></td>
            <td><button class="action-btn qr" onclick="showMemberQr(${m.id})"><i class="fas fa-qrcode"></i></button></td>
            <td>
                <button class="action-btn edit" onclick="editMember(${m.id})"><i class="fas fa-edit"></i></button>
                <button class="action-btn delete" onclick="deleteMember(${m.id})"><i class="fas fa-trash"></i></button>
                <button class="action-btn" onclick="printMemberCard(${m.id})"><i class="fas fa-id-card"></i></button>
            </td>
        </tr>
    `).join('');
    
    const paginationContainer = document.getElementById('membersPagination');
    if (paginationContainer) {
        let paginationHtml = '';
        for (let i = 1; i <= totalPages; i++) {
            paginationHtml += `<button class="${i === currentMemberPage ? 'active' : ''}" onclick="goToMemberPage(${i})">${i}</button>`;
        }
        paginationContainer.innerHTML = paginationHtml;
    }
}

function goToMemberPage(page) {
    currentMemberPage = page;
    renderMembersTable();
}

function addMember(memberData) {
    const newMember = {
        id: Date.now(),
        ...memberData,
        status: 'active',
        startDate: new Date().toISOString().split('T')[0]
    };
    
    const endDate = new Date();
    switch(memberData.plan) {
        case 'شهري': endDate.setMonth(endDate.getMonth() + 1); break;
        case '3 أشهر': endDate.setMonth(endDate.getMonth() + 3); break;
        case '6 أشهر': endDate.setMonth(endDate.getMonth() + 6); break;
        case 'سنوي': endDate.setFullYear(endDate.getFullYear() + 1); break;
        default: endDate.setMonth(endDate.getMonth() + 1);
    }
    newMember.endDate = endDate.toISOString().split('T')[0];
    
    members.push(newMember);
    saveAllData();
    updateDashboardStats();
    renderMembersTable();
    populateSelects();
    updateCalendar();
    closeModal('memberModal');
}

function editMember(id) {
    const member = members.find(m => m.id === id);
    if (!member) return;
    
    document.getElementById('modalTitle').innerText = 'تعديل بيانات العضو';
    document.getElementById('memberId').value = member.id;
    document.getElementById('memberName').value = member.name;
    document.getElementById('memberPhone').value = member.phone;
    document.getElementById('memberEmail').value = member.email || '';
    document.getElementById('memberPlan').value = member.plan;
    
    openModal('memberModal');
}

function updateMember(id, updatedData) {
    const index = members.findIndex(m => m.id === id);
    if (index !== -1) {
        members[index] = { ...members[index], ...updatedData };
        saveAllData();
        updateDashboardStats();
        renderMembersTable();
        populateSelects();
        updateCalendar();
    }
}

function deleteMember(id) {
    if (confirm('هل أنت متأكد من حذف هذا العضو؟')) {
        members = members.filter(m => m.id !== id);
        attendance = attendance.filter(a => a.memberId !== id);
        payments = payments.filter(p => p.memberId !== id);
        weightRecords = weightRecords.filter(w => w.memberId !== id);
        saveAllData();
        updateDashboardStats();
        renderMembersTable();
        renderAttendanceTable();
        renderPaymentsTable();
        populateSelects();
        updateCalendar();
        updateProgressView();
    }
}

// ========== ATTENDANCE ==========
function renderAttendanceTable() {
    const tbody = document.getElementById('attendanceList');
    if (!tbody) return;
    
    const sorted = [...attendance].reverse();
    tbody.innerHTML = sorted.map(a => {
        const member = members.find(m => m.id === a.memberId);
        return `
            <tr>
                <td>${member?.name || 'غير معروف'}</td>
                <td>${a.date}</td>
                <td>${a.time}</td>
            </tr>
        `;
    }).join('');
    
    const today = new Date().toISOString().split('T')[0];
    const todayCount = attendance.filter(a => a.date === today).length;
    const todayElem = document.getElementById('todayAttendance');
    if (todayElem) todayElem.innerText = todayCount;
    
    const totalDays = new Set(attendance.map(a => a.date)).size;
    const totalDaysElem = document.getElementById('totalTrainingDays');
    if (totalDaysElem) totalDaysElem.innerText = totalDays;
    
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    
    const attendanceThisMonth = attendance.filter(a => {
        const aDate = new Date(a.date);
        return aDate.getMonth() === currentMonth && aDate.getFullYear() === currentYear;
    });
    
    const uniqueDays = new Set(attendanceThisMonth.map(a => a.date)).size;
    const rate = Math.round((uniqueDays / daysInMonth) * 100);
    const rateElem = document.getElementById('attendanceRate');
    if (rateElem) rateElem.innerHTML = isNaN(rate) ? '0%' : rate + '%';
}

function checkinMember(memberId) {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const time = now.toLocaleTimeString('ar-EG');
    
    if (attendance.some(a => a.memberId === memberId && a.date === today)) {
        alert('⚠️ تم تسجيل حضور هذا العضو اليوم بالفعل');
        return;
    }
    
    attendance.push({ memberId, date: today, time });
    saveAllData();
    renderAttendanceTable();
    updateDashboardStats();
    alert('✅ تم تسجيل الحضور بنجاح');
}

// ========== PAYMENTS ==========
function renderPaymentsTable() {
    const tbody = document.getElementById('paymentsList');
    if (!tbody) return;
    
    const sorted = [...payments].reverse();
    tbody.innerHTML = sorted.map(p => {
        const member = members.find(m => m.id === p.memberId);
        return `
            <tr>
                <td>${member?.name || 'غير معروف'}</td>
                <td>${p.amount} ج</td>
                <td>${p.date}</td>
                <td>${p.method}</td>
            </table>
        `;
    }).join('');
    
    const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
    const totalRevenueElem = document.getElementById('totalRevenue');
    if (totalRevenueElem) totalRevenueElem.innerHTML = totalRevenue + ' ج';
    
    const expiredMembers = members.filter(m => m.status === 'expired');
    const totalDebtsElem = document.getElementById('totalDebts');
    if (totalDebtsElem) totalDebtsElem.innerHTML = (expiredMembers.length * 500) + ' ج';
}

function addPayment(paymentData) {
    const newPayment = {
        id: Date.now(),
        ...paymentData,
        date: new Date().toISOString().split('T')[0]
    };
    payments.push(newPayment);
    saveAllData();
    renderPaymentsTable();
    updateDashboardStats();
    closeModal('paymentModal');
}

// ========== QR CODE SYSTEM ==========
function startQrScanner() {
    const readerElement = document.getElementById('qr-reader');
    if (!readerElement) return;
    
    html5QrCode = new Html5Qrcode("qr-reader");
    const config = { fps: 10, qrbox: { width: 250, height: 250 } };
    
    html5QrCode.start({ facingMode: "environment" }, config, (decodedText) => {
        const memberId = parseInt(decodedText);
        if (members.find(m => m.id === memberId)) {
            checkinMember(memberId);
            html5QrCode.stop();
            readerElement.style.display = 'none';
        } else {
            alert('⚠️ QR Code غير صالح');
        }
    }, (error) => {});
}

function initQrScanner() {
    const scannerBtn = document.getElementById('showQrScannerBtn');
    if (!scannerBtn) return;
    
    scannerBtn.addEventListener('click', () => {
        const readerElement = document.getElementById('qr-reader');
        if (readerElement.style.display === 'none' || readerElement.style.display === '') {
            readerElement.style.display = 'block';
            startQrScanner();
        } else {
            readerElement.style.display = 'none';
            if (html5QrCode) html5QrCode.stop();
        }
    });
}

function showMemberQr(memberId) {
    const member = members.find(m => m.id === memberId);
    if (!member) return;
    
    const qrContainer = document.getElementById('memberQrCode');
    if (qrContainer) {
        qrContainer.innerHTML = '';
        new QRCode(qrContainer, {
            text: memberId.toString(),
            width: 200,
            height: 200,
            colorDark: "#10b981",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
        });
    }
    
    currentQrMemberId = memberId;
    openModal('qrModal');
}

function downloadQr() {
    const qrCanvas = document.querySelector('#memberQrCode canvas');
    if (qrCanvas) {
        const link = document.createElement('a');
        link.download = `member_${currentQrMemberId}_qr.png`;
        link.href = qrCanvas.toDataURL();
        link.click();
    }
}

// ========== PROGRESS TRACKING ==========
function updateProgressView() {
    const memberSelect = document.getElementById('progressMemberSelect');
    if (!memberSelect) return;
    
    const memberId = memberSelect.value;
    if (!memberId) return;
    
    currentProgressMemberId = parseInt(memberId);
    const records = weightRecords.filter(w => w.memberId === currentProgressMemberId).sort((a, b) => new Date(a.date) - new Date(b.date));
    
    if (records.length > 0) {
        const current = records[records.length - 1];
        const previous = records[records.length - 2];
        const currentWeightElem = document.getElementById('currentWeight');
        if (currentWeightElem) currentWeightElem.innerHTML = current.weight + ' كجم';
        
        if (previous) {
            const prevWeightElem = document.getElementById('previousWeight');
            if (prevWeightElem) prevWeightElem.innerHTML = previous.weight + ' كجم';
            
            const change = (current.weight - previous.weight).toFixed(1);
            const changeElem = document.getElementById('weightChange');
            if (changeElem) changeElem.innerHTML = `<span style="color:${change < 0 ? '#10b981' : change > 0 ? '#ef4444' : '#f59e0b'}">${change} كجم</span>`;
        } else {
            const prevWeightElem = document.getElementById('previousWeight');
            if (prevWeightElem) prevWeightElem.innerHTML = '-';
            const changeElem = document.getElementById('weightChange');
            if (changeElem) changeElem.innerHTML = '-';
        }
    } else {
        const currentWeightElem = document.getElementById('currentWeight');
        if (currentWeightElem) currentWeightElem.innerHTML = 'لا توجد بيانات';
        const prevWeightElem = document.getElementById('previousWeight');
        if (prevWeightElem) prevWeightElem.innerHTML = '-';
        const changeElem = document.getElementById('weightChange');
        if (changeElem) changeElem.innerHTML = '-';
    }
    
    const tbody = document.getElementById('progressList');
    if (tbody) {
        tbody.innerHTML = records.map(r => `
            <tr>
                <td>${r.date}</td>
                <td>${r.weight} كجم</td>
                <td>${r.bodyFat || '-'}%</td>
                <td>${r.notes || '-'}</td>
            </tr>
        `).join('');
    }
    
    if (weightProgressChart) {
        weightProgressChart.data.labels = records.map(r => r.date);
        weightProgressChart.data.datasets[0].data = records.map(r => r.weight);
        weightProgressChart.update();
    }
}

function addWeightRecord(memberId, weight, bodyFat, notes) {
    weightRecords.push({
        id: Date.now(),
        memberId: parseInt(memberId),
        weight: parseFloat(weight),
        bodyFat: bodyFat ? parseFloat(bodyFat) : null,
        notes: notes || '',
        date: new Date().toISOString().split('T')[0]
    });
    saveAllData();
    updateProgressView();
    closeModal('weightRecordModal');
}

// ========== WORKOUT PLANS ==========
const workoutData = {
    beginner: {
        السبت: ['تمارين كارديو 20 دقيقة', 'تمرين الضغط 3x10', 'قفز الحبل 3x30 ثانية'],
        الأحد: ['تمارين بطن 4x15', 'بلانك 3x30 ثانية', 'تمرين الأرجل 3x12'],
        الاثنين: ['راحة نشطة - مشي 30 دقيقة', 'تمارين إطالة'],
        الثلاثاء: ['تمارين الصدر 3x10', 'تمارين الظهر 3x12', 'تمارين الكتف 3x10'],
        الأربعاء: ['كارديو 25 دقيقة', 'تمارين الذراعين 3x12'],
        الخميس: ['تمارين كاملة الجسم 4x10', 'تمارين توازن'],
        الجمعة: ['راحة تامة']
    },
    intermediate: {
        السبت: ['جري 5 كم', 'تمرين الضغط 4x12', 'سحب 4x8', 'قرفصاء 4x15'],
        الأحد: ['تمارين بطن متقدمة 5x20', 'بلانك جانبي 3x40 ثانية', 'انخفاضات 4x12'],
        الاثنين: ['كارديو عالي الكثافة 30 دقيقة', 'تمارين المرونة'],
        الثلاثاء: ['صدر + تراي 5x12', 'ظهر + باي 5x12', 'كتف 4x10'],
        الأربعاء: ['تمارين الأرجل 5x15', 'رفع ربلة الساق 5x20'],
        الخميس: ['تمارين متقطعة HIIT 20 دقيقة', 'تمارين أساسية'],
        الجمعة: ['راحة نشطة - يوغا']
    },
    advanced: {
        السبت: ['جري 8 كم', 'تمارين قوة 5x5', 'سحب بوزن إضافي 5x5', 'قرفصاء بوزن 5x5'],
        الأحد: ['تمارين بطن متقدمة 5x25', 'بلانك مع وزن 4x45 ثانية', 'تمارين انفجارية'],
        الاثنين: ['كارديو عالي الكثافة 45 دقيقة', 'تمارين plyometric'],
        الثلاثاء: ['صدر ثقيل 5x5', 'تراي 5x12', 'ظهر ثقيل 5x5', 'باي 5x12'],
        الأربعاء: ['أرجل ثقيل 5x5', 'رفع مميت 5x5', 'قفزات صندوق 4x10'],
        الخميس: ['تمارين كروس فيت', 'تمارين أولمبية'],
        الجمعة: ['راحة تامة مع تمارين إطالة']
    }
};

function updateWorkoutPlan() {
    const level = document.getElementById('workoutLevel')?.value || 'beginner';
    const plan = workoutData[level];
    const container = document.getElementById('workoutPlan');
    if (!container) return;
    
    container.innerHTML = Object.entries(plan).map(([day, exercises]) => `
        <div class="workout-day">
            <h3>${day}</h3>
            ${exercises.map((ex, idx) => {
                const completed = workoutProgress[`${level}_${day}_${idx}`] || false;
                return `
                    <div class="workout-exercise ${completed ? 'completed' : ''}">
                        <input type="checkbox" data-level="${level}" data-day="${day}" data-ex="${idx}" ${completed ? 'checked' : ''}>
                        <label>${ex}</label>
                    </div>
                `;
            }).join('')}
        </div>
    `).join('');
    
    document.querySelectorAll('.workout-exercise input[type="checkbox"]').forEach(cb => {
        cb.addEventListener('change', (e) => {
            const level = cb.dataset.level;
            const day = cb.dataset.day;
            const ex = cb.dataset.ex;
            const key = `${level}_${day}_${ex}`;
            workoutProgress[key] = cb.checked;
            saveAllData();
            cb.closest('.workout-exercise').classList.toggle('completed', cb.checked);
        });
    });
}

// ========== NUTRITION PLANS ==========
const nutritionData = {
    bulk: {
        'وجبة الإفطار': ['شوفان مع حليب كامل الدسم', '4 بيضات كاملة', 'موزة', 'مكسرات'],
        'وجبة الغداء': ['صدر دجاج 200 جم', 'أرز بني 250 جم', 'خضار مشكل', 'زيت زيتون'],
        'وجبة العشاء': ['لحم أحمر 200 جم', 'بطاطس مسلوقة', 'سلطة خضراء'],
        'سناك': ['مكمل بروتين', 'زبادي يوناني', 'تمر']
    },
    cut: {
        'وجبة الإفطار': ['شوفان مع ماء', 'بياض بيض 6', 'حبة تفاح'],
        'وجبة الغداء': ['سمك أو دجاج 150 جم', 'خضار مشوي', 'كمية قليلة من الكربوهيدرات'],
        'وجبة العشاء': ['جبنة قريش', 'خيار', 'خس'],
        'سناك': ['مكمل بروتين مع ماء', 'لوز']
    },
    muscle: {
        'وجبة الإفطار': ['شوفان بروتين', '5 بيضات', 'أفوكادو'],
        'وجبة الغداء': ['دجاج أو لحم 200 جم', 'أرز بني 200 جم', 'خضار', 'زيت جوز الهند'],
        'وجبة العشاء': ['سمك سلمون 200 جم', 'بطاطا حلوة', 'بروكلي'],
        'سناك': ['مكمل بروتين', 'زبادي يوناني مع عسل', 'موزة']
    }
};

function updateNutritionPlan() {
    const goal = document.getElementById('nutritionGoal')?.value || 'bulk';
    const plan = nutritionData[goal];
    const container = document.getElementById('nutritionPlan');
    if (!container) return;
    
    container.innerHTML = Object.entries(plan).map(([meal, items]) => `
        <div class="meal-plan">
            <h3>🍽️ ${meal}</h3>
            <ul>
                ${items.map(item => `<li>${item}</li>`).join('')}
            </ul>
        </div>
    `).join('');
}

// ========== TIMER ==========
function updateTimerDisplay() {
    const minutes = Math.floor(timerSeconds / 60);
    const seconds = timerSeconds % 60;
    const display = document.getElementById('timerDisplay');
    if (display) display.innerText = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

function startTimer() {
    if (timerRunning) return;
    if (timerSeconds <= 0) {
        const minutes = parseInt(document.getElementById('timerMinutes')?.value) || 0;
        const seconds = parseInt(document.getElementById('timerSeconds')?.value) || 0;
        timerSeconds = (minutes * 60) + seconds;
    }
    if (timerSeconds <= 0) return;
    
    timerRunning = true;
    timerInterval = setInterval(() => {
        if (timerSeconds > 0) {
            timerSeconds--;
            updateTimerDisplay();
        }
        if (timerSeconds === 0) {
            stopTimer();
            alert('⏰ انتهى وقت التمرين!');
        }
    }, 1000);
}

function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    timerRunning = false;
}

function resetTimer() {
    stopTimer();
    timerSeconds = 0;
    updateTimerDisplay();
    const minutesInput = document.getElementById('timerMinutes');
    const secondsInput = document.getElementById('timerSeconds');
    if (minutesInput) minutesInput.value = '';
    if (secondsInput) secondsInput.value = '';
}

// ========== CALENDAR ==========
function updateCalendar() {
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    let startWeekday = firstDay.getDay();
    
    const container = document.getElementById('calendarContainer');
    if (!container) return;
    
    const monthNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    const weekdays = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
    
    let adjustedStartDay = startWeekday === 0 ? 6 : startWeekday - 1;
    
    let html = `
        <div class="calendar-header">
            <button onclick="previousMonth()"><i class="fas fa-chevron-right"></i></button>
            <h3>${monthNames[month]} ${year}</h3>
            <button onclick="nextMonth()"><i class="fas fa-chevron-left"></i></button>
        </div>
        <div class="calendar-weekdays">
            ${weekdays.map(day => `<div>${day}</div>`).join('')}
        </div>
        <div class="calendar-days">
    `;
    
    for (let i = 0; i < adjustedStartDay; i++) {
        html += '<div class="calendar-day"></div>';
    }
    
    const events = {};
    members.forEach(m => {
        const endDate = new Date(m.endDate);
        if (endDate.getMonth() === month && endDate.getFullYear() === year && m.status === 'active') {
            const day = endDate.getDate();
            if (!events[day]) events[day] = [];
            events[day].push({ type: 'expiring', member: m.name });
        }
    });
    
    attendance.forEach(a => {
        const aDate = new Date(a.date);
        if (aDate.getMonth() === month && aDate.getFullYear() === year) {
            const day = aDate.getDate();
            if (!events[day]) events[day] = [];
            events[day].push({ type: 'attendance' });
        }
    });
    
    for (let d = 1; d <= daysInMonth; d++) {
        const isToday = d === new Date().getDate() && month === new Date().getMonth() && year === new Date().getFullYear();
        const hasEvent = events[d] && events[d].length > 0;
        html += `
            <div class="calendar-day ${isToday ? 'today' : ''} ${hasEvent ? 'has-event' : ''}" onclick="showDayEvents(${d}, ${month}, ${year})">
                ${d}
            </div>
        `;
    }
    
    html += '</div>';
    container.innerHTML = html;
}

function previousMonth() {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() - 1);
    updateCalendar();
}

function nextMonth() {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() + 1);
    updateCalendar();
}

function showDayEvents(day, month, year) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    
    const expiringOnDay = members.filter(m => m.endDate === dateStr && m.status === 'active');
    const attendanceOnDay = attendance.filter(a => a.date === dateStr);
    const paymentsOnDay = payments.filter(p => p.date === dateStr);
    
    const eventsContainer = document.getElementById('calendarEvents');
    if (!eventsContainer) return;
    
    let html = `<h3>أحداث يوم ${day}/${month + 1}/${year}</h3>`;
    
    if (expiringOnDay.length > 0) {
        html += `<div class="event-item"><i class="fas fa-exclamation-triangle" style="color:#f59e0b"></i><span>اشتراكات منتهية: ${expiringOnDay.map(m => m.name).join(', ')}</span></div>`;
    }
    
    if (attendanceOnDay.length > 0) {
        html += `<div class="event-item"><i class="fas fa-calendar-check" style="color:#10b981"></i><span>حضور: ${attendanceOnDay.length} عضو</span></div>`;
    }
    
    if (paymentsOnDay.length > 0) {
        const total = paymentsOnDay.reduce((sum, p) => sum + p.amount, 0);
        html += `<div class="event-item"><i class="fas fa-money-bill-wave" style="color:#3b82f6"></i><span>مدفوعات: ${total} ج</span></div>`;
    }
    
    if (expiringOnDay.length === 0 && attendanceOnDay.length === 0 && paymentsOnDay.length === 0) {
        html += `<div class="event-item">لا توجد أحداث في هذا اليوم</div>`;
    }
    
    eventsContainer.innerHTML = html;
}

// ========== BMI CALCULATOR ==========
function calculateBMI() {
    const weight = parseFloat(document.getElementById('bmiWeight').value);
    const height = parseFloat(document.getElementById('bmiHeight').value);
    const gender = document.getElementById('bmiGender').value;
    const age = parseInt(document.getElementById('bmiAge').value);
    const resultDiv = document.getElementById('bmiAdvancedResult');
    
    if (!weight || !height || !age) {
        if (resultDiv) resultDiv.innerHTML = '<p style="color:#ef4444">⚠️ من فضلك أدخل جميع البيانات</p>';
        return;
    }
    
    const h = height / 100;
    const bmi = (weight / (h * h)).toFixed(1);
    let status = '', color = '', advice = '';
    
    if (bmi < 18.5) {
        status = 'نحافة';
        color = '#f59e0b';
        advice = 'يُنصح بزيادة السعرات الحرارية وتناول بروتين إضافي ومكملات غذائية.';
    } else if (bmi < 25) {
        status = 'وزن طبيعي';
        color = '#10b981';
        advice = 'ممتاز! حافظ على وزنك باتباع نظام غذائي متوازن وتمارين منتظمة.';
    } else if (bmi < 30) {
        status = 'زيادة وزن';
        color = '#f59e0b';
        advice = 'يُنصح بتقليل السعرات الحرارية وزيادة تمارين الكارديو.';
    } else {
        status = 'سمنة';
        color = '#ef4444';
        advice = 'يُنصح باستشارة مدرب وطبيب لوضع خطة غذائية وتمارين مكثفة.';
    }
    
    const minIdeal = (18.5 * h * h).toFixed(1);
    const maxIdeal = (24.9 * h * h).toFixed(1);
    
    if (resultDiv) {
        resultDiv.innerHTML = `
            <div style="margin-top:20px; padding:20px; border-radius:16px; background:var(--bg-primary); text-align:center">
                <h2 style="color:${color}; font-size:3rem">${bmi}</h2>
                <h3 style="color:${color}">${status}</h3>
                <p style="margin-top:15px"><strong>الوزن المثالي:</strong> بين ${minIdeal} - ${maxIdeal} كجم</p>
                <p style="margin-top:10px; font-size:0.9rem">💡 ${advice}</p>
            </div>
        `;
    }
}

// ========== EXPORT FUNCTIONS ==========
function exportMembersToPDF() {
    const membersToExport = members;
    let html = `
        <html>
        <head>
            <meta charset="UTF-8">
            <title>تقرير الأعضاء - Power Gym Pro</title>
            <style>
                body { font-family: 'Cairo', sans-serif; margin: 40px; }
                h1 { color: #10b981; text-align: center; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 10px; text-align: right; }
                th { background: #10b981; color: white; }
                .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
            </style>
        </head>
        <body>
            <h1>🏋️ تقرير الأعضاء - Power Gym Pro</h1>
            <p>تاريخ التقرير: ${new Date().toLocaleDateString('ar-EG')}</p>
            <p>إجمالي الأعضاء: ${membersToExport.length}</p>
            <table>
                <thead>
                    <tr><th>الاسم</th><th>الهاتف</th><th>البريد</th><th>الباقة</th><th>تاريخ البدء</th><th>تاريخ الانتهاء</th><th>الحالة</th></tr>
                </thead>
                <tbody>
                    ${membersToExport.map(m => `
                        <tr><td>${m.name}</td><td>${m.phone}</td><td>${m.email || '-'}</td><td>${m.plan}</td><td>${m.startDate}</td><td>${m.endDate}</td><td>${m.status === 'active' ? 'نشط' : 'منتهي'}</td></tr>
                    `).join('')}
                </tbody>
            </table>
            <div class="footer">Power Gym Pro - نظام إدارة الصالات الرياضية المتكامل</div>
        </body>
        </html>
    `;
    
    const win = window.open();
    win.document.write(html);
    win.document.close();
    win.print();
}

function exportPaymentsToPDF() {
    let html = `
        <html>
        <head>
            <meta charset="UTF-8">
            <title>تقرير المدفوعات - Power Gym Pro</title>
            <style>
                body { font-family: 'Cairo', sans-serif; margin: 40px; }
                h1 { color: #10b981; text-align: center; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 10px; text-align: right; }
                th { background: #10b981; color: white; }
                .total { margin-top: 20px; font-size: 18px; font-weight: bold; text-align: left; }
            </style>
        </head>
        <body>
            <h1>💰 تقرير المدفوعات - Power Gym Pro</h1>
            <p>تاريخ التقرير: ${new Date().toLocaleDateString('ar-EG')}</p>
            </table>
                <thead><tr><th>العضو</th><th>المبلغ</th><th>التاريخ</th><th>طريقة الدفع</th></tr></thead>
                <tbody>
                    ${payments.map(p => {
                        const member = members.find(m => m.id === p.memberId);
                        return `<tr><td>${member?.name || 'غير معروف'}</td><td>${p.amount} ج</td><td>${p.date}</td><td>${p.method}</td></tr>`;
                    }).join('')}
                </tbody>
            </table>
            <div class="total">إجمالي الإيرادات: ${payments.reduce((sum, p) => sum + p.amount, 0)} ج</div>
            <div class="footer">Power Gym Pro - نظام إدارة الصالات الرياضية المتكامل</div>
        </body>
        </html>
    `;
    
    const win = window.open();
    win.document.write(html);
    win.document.close();
    win.print();
}

function exportAttendanceToPDF() {
    let html = `
        <html>
        <head>
            <meta charset="UTF-8">
            <title>تقرير الحضور - Power Gym Pro</title>
            <style>
                body { font-family: 'Cairo', sans-serif; margin: 40px; }
                h1 { color: #10b981; text-align: center; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 10px; text-align: right; }
                th { background: #10b981; color: white; }
            </style>
        </head>
        <body>
            <h1>📅 تقرير الحضور - Power Gym Pro</h1>
            <p>تاريخ التقرير: ${new Date().toLocaleDateString('ar-EG')}</p>
            <p>إجمالي تسجيلات الحضور: ${attendance.length}</p>
            <table>
                <thead><tr><th>العضو</th><th>تاريخ الحضور</th><th>الوقت</th></tr></thead>
                <tbody>
                    ${attendance.map(a => {
                        const member = members.find(m => m.id === a.memberId);
                        return `<tr><td>${member?.name || 'غير معروف'}</td><td>${a.date}</td><td>${a.time}</td></tr>`;
                    }).join('')}
                </tbody>
            </table>
            <div class="footer">Power Gym Pro - نظام إدارة الصالات الرياضية المتكامل</div>
        </body>
        </html>
    `;
    
    const win = window.open();
    win.document.write(html);
    win.document.close();
    win.print();
}

// ========== MEMBER CARD ==========
function printMemberCard(memberId) {
    const member = members.find(m => m.id === memberId);
    if (!member) return;
    
    const cardHtml = `
        <html>
        <head>
            <meta charset="UTF-8">
            <title>بطاقة عضوية - ${member.name}</title>
            <style>
                body { font-family: 'Cairo', sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #f0f0f0; margin: 0; padding: 20px; }
                .card { width: 350px; background: linear-gradient(135deg, #1f2937, #111827); color: white; border-radius: 20px; padding: 25px; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,0.3); }
                .card h2 { color: #10b981; margin-bottom: 5px; font-size: 24px; }
                .card h3 { font-size: 16px; margin-bottom: 15px; opacity: 0.8; }
                .qr { margin: 20px auto; width: 150px; height: 150px; background: white; padding: 10px; border-radius: 10px; }
                .card-info { text-align: right; margin-top: 20px; border-top: 1px solid rgba(255,255,255,0.2); padding-top: 15px; }
                .card-info p { margin: 8px 0; font-size: 14px; }
                .card-info strong { color: #10b981; }
                .footer { margin-top: 15px; font-size: 10px; opacity: 0.6; }
            </style>
        </head>
        <body>
            <div class="card">
                <h2>POWER GYM</h2>
                <h3>بطاقة عضوية</h3>
                <div class="qr" id="qrCode"></div>
                <div class="card-info">
                    <p><strong>الاسم:</strong> ${member.name}</p>
                    <p><strong>الهاتف:</strong> ${member.phone}</p>
                    <p><strong>البريد:</strong> ${member.email || '-'}</p>
                    <p><strong>الباقة:</strong> ${member.plan}</p>
                    <p><strong>تاريخ البدء:</strong> ${member.startDate}</p>
                    <p><strong>تاريخ الانتهاء:</strong> ${member.endDate}</p>
                </div>
                <div class="footer">Power Gym Pro - العب بقوة</div>
            </div>
            <script src="https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js"><\/script>
            <script>
                new QRCode(document.getElementById("qrCode"), {
                    text: "${member.id}",
                    width: 130,
                    height: 130,
                    colorDark: "#000000",
                    colorLight: "#ffffff"
                });
            <\/script>
        </body>
        </html>
    `;
    
    const win = window.open();
    win.document.write(cardHtml);
    win.document.close();
    win.print();
}

// ========== BACKUP & RESTORE ==========
function backupData() {
    const data = {
        members, attendance, payments, workoutProgress, weightRecords, notifications,
        backupDate: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `powergym_backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
}

function restoreData(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            members = data.members || [];
            attendance = data.attendance || [];
            payments = data.payments || [];
            workoutProgress = data.workoutProgress || {};
            weightRecords = data.weightRecords || [];
            notifications = data.notifications || [];
            saveAllData();
            alert('✅ تم استعادة البيانات بنجاح');
            location.reload();
        } catch (error) {
            alert('❌ ملف غير صالح');
        }
    };
    reader.readAsText(file);
}

// ========== WHATSAPP REMINDER ==========
function sendWhatsAppReminder(memberId) {
    const member = members.find(m => m.id === memberId);
    if (!member) return;
    
    const message = `🔔 تذكير من Power Gym:\n\nعزيزي ${member.name}،\nاشتراكك سينتهي يوم ${member.endDate}.\n\nللتواصل والاستعلام: 010044361065`;
    const url = `https://wa.me/${member.phone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
}

// ========== POPULATE SELECTS ==========
function populateSelects() {
    const memberSelect = document.getElementById('attendanceMemberSelect');
    const paymentMemberSelect = document.getElementById('paymentMemberId');
    const progressMemberSelect = document.getElementById('progressMemberSelect');
    
    if (memberSelect) {
        memberSelect.innerHTML = '<option value="">اختر العضو</option>' + 
            members.map(m => `<option value="${m.id}">${m.name}</option>`).join('');
    }
    
    if (paymentMemberSelect) {
        paymentMemberSelect.innerHTML = members.map(m => `<option value="${m.id}">${m.name} - ${m.plan}</option>`).join('');
    }
    
    if (progressMemberSelect) {
        progressMemberSelect.innerHTML = '<option value="">اختر العضو</option>' + 
            members.map(m => `<option value="${m.id}">${m.name}</option>`).join('');
        progressMemberSelect.removeEventListener('change', updateProgressView);
        progressMemberSelect.addEventListener('change', updateProgressView);
    }
}

// ========== MODAL FUNCTIONS ==========
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add('active');
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove('active');
}

// ========== THEME ==========
function initTheme() {
    if (localStorage.getItem('theme') === 'light') {
        document.body.classList.add('light');
        if (themeToggle) themeToggle.innerHTML = '<i class="fas fa-sun"></i><span>المظهر الفاتح</span>';
    }
    
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            document.body.classList.toggle('light');
            if (document.body.classList.contains('light')) {
                localStorage.setItem('theme', 'light');
                themeToggle.innerHTML = '<i class="fas fa-sun"></i><span>المظهر الفاتح</span>';
            } else {
                localStorage.setItem('theme', 'dark');
                themeToggle.innerHTML = '<i class="fas fa-moon"></i><span>المظهر الداكن</span>';
            }
            updateChartsData();
        });
    }
}

// ========== EVENT LISTENERS ==========
function initEventListeners() {
    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
        });
    }
    
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const pageId = item.getAttribute('data-page') + 'Page';
            
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            
            pages.forEach(page => page.classList.remove('active'));
            const activePage = document.getElementById(pageId);
            if (activePage) activePage.classList.add('active');
            
            const pageName = item.querySelector('span')?.innerText || 'لوحة التحكم';
            if (pageTitle) pageTitle.innerText = pageName;
            
            if (sidebar.classList.contains('open')) {
                sidebar.classList.remove('open');
            }
        });
    });
    
    const memberForm = document.getElementById('memberForm');
    if (memberForm) {
        memberForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const id = document.getElementById('memberId').value;
            const memberData = {
                name: document.getElementById('memberName').value,
                phone: document.getElementById('memberPhone').value,
                email: document.getElementById('memberEmail').value,
                plan: document.getElementById('memberPlan').value
            };
            
            if (id) {
                updateMember(parseInt(id), memberData);
            } else {
                addMember(memberData);
            }
            
            memberForm.reset();
            document.getElementById('memberId').value = '';
            closeModal('memberModal');
        });
    }
    
    const paymentForm = document.getElementById('paymentForm');
    if (paymentForm) {
        paymentForm.addEventListener('submit', (e) => {
            e.preventDefault();
            addPayment({
                memberId: parseInt(document.getElementById('paymentMemberId').value),
                amount: parseFloat(document.getElementById('paymentAmount').value),
                method: document.getElementById('paymentMethod').value
            });
            paymentForm.reset();
            closeModal('paymentModal');
        });
    }
    
    const weightForm = document.getElementById('weightRecordForm');
    if (weightForm) {
        weightForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (currentProgressMemberId) {
                addWeightRecord(
                    currentProgressMemberId,
                    document.getElementById('recordWeight').value,
                    document.getElementById('recordBodyFat').value,
                    document.getElementById('recordNotes').value
                );
                weightForm.reset();
                closeModal('weightRecordModal');
            }
        });
    }
    
    const addMemberBtn = document.getElementById('addMemberBtn');
    if (addMemberBtn) {
        addMemberBtn.addEventListener('click', () => {
            document.getElementById('modalTitle').innerText = 'إضافة عضو جديد';
            document.getElementById('memberId').value = '';
            document.getElementById('memberForm').reset();
            openModal('memberModal');
        });
    }
    
    const addPaymentBtn = document.getElementById('addPaymentBtn');
    if (addPaymentBtn) addPaymentBtn.addEventListener('click', () => openModal('paymentModal'));
    
    const addWeightBtn = document.getElementById('addWeightRecordBtn');
    if (addWeightBtn) addWeightBtn.addEventListener('click', () => openModal('weightRecordModal'));
    
    const checkinBtn = document.getElementById('checkinBtn');
    if (checkinBtn) {
        checkinBtn.addEventListener('click', () => {
            const memberId = document.getElementById('attendanceMemberSelect').value;
            if (memberId) {
                checkinMember(parseInt(memberId));
            } else {
                alert('⚠️ من فضلك اختر العضو أولاً');
            }
        });
    }
    
    const calculateBmiBtn = document.getElementById('calculateBmiBtn');
    if (calculateBmiBtn) calculateBmiBtn.addEventListener('click', calculateBMI);
    
    const timerStart = document.getElementById('timerStart');
    const timerPause = document.getElementById('timerPause');
    const timerResetBtn = document.getElementById('timerReset');
    
    if (timerStart) timerStart.addEventListener('click', startTimer);
    if (timerPause) timerPause.addEventListener('click', stopTimer);
    if (timerResetBtn) timerResetBtn.addEventListener('click', resetTimer);
    
    const exportMembersBtn = document.getElementById('exportMembersFullBtn');
    const exportPaymentsBtn = document.getElementById('exportPaymentsBtn');
    const exportAttendanceBtn = document.getElementById('exportAttendanceBtn');
    const exportReportBtn = document.getElementById('exportMembersReport');
    
    if (exportMembersBtn) exportMembersBtn.addEventListener('click', exportMembersToPDF);
    if (exportPaymentsBtn) exportPaymentsBtn.addEventListener('click', exportPaymentsToPDF);
    if (exportAttendanceBtn) exportAttendanceBtn.addEventListener('click', exportAttendanceToPDF);
    if (exportReportBtn) exportReportBtn.addEventListener('click', exportMembersToPDF);
    
    const searchInput = document.getElementById('searchMember');
    const filterPlan = document.getElementById('filterPlan');
    const filterStatus = document.getElementById('filterStatus');
    
    if (searchInput) searchInput.addEventListener('input', () => { currentMemberPage = 1; renderMembersTable(); });
    if (filterPlan) filterPlan.addEventListener('change', () => { currentMemberPage = 1; renderMembersTable(); });
    if (filterStatus) filterStatus.addEventListener('change', () => { currentMemberPage = 1; renderMembersTable(); });
    
    const workoutLevel = document.getElementById('workoutLevel');
    if (workoutLevel) workoutLevel.addEventListener('change', updateWorkoutPlan);
    
    const nutritionGoal = document.getElementById('nutritionGoal');
    if (nutritionGoal) nutritionGoal.addEventListener('change', updateNutritionPlan);
}

// ========== CLOSE MODALS ON CLICK OUTSIDE ==========
window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.classList.remove('active');
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal.active').forEach(modal => {
            modal.classList.remove('active');
        });
    }
});

// ========== INITIALIZATION ==========
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    updateExpiredSubscriptions();
    initCharts();
    updateDashboardStats();
    renderMembersTable();
    renderAttendanceTable();
    renderPaymentsTable();
    populateSelects();
    updateWorkoutPlan();
    updateNutritionPlan();
    updateCalendar();
    updateNotificationsList();
    initEventListeners();
    initTheme();
    initQrScanner();
    checkExpiringSubscriptions();
    
    setInterval(() => {
        updateDashboardStats();
        checkExpiringSubscriptions();
        updateExpiredSubscriptions();
    }, 60000);
});