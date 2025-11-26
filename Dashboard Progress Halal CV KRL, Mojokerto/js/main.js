document.addEventListener('DOMContentLoaded', function() {
    // --- Konfigurasi Kolom Kunci ---
    // Aplikasi akan mencari kolom dengan nama-nama ini di file CSV Anda.
    const CONFIG = {
        STATUS_COLUMN: 'Status',
        DESCRIPTION_COLUMN: 'Deskripsi Kegiatan',
        PHASE_COLUMN: 'Tahapan'
    };

    // --- Referensi Elemen DOM ---
    const dom = {
        lastUpdated: document.getElementById('last-updated'),
        progressBar: document.getElementById('progress-bar-inner'),
        progressText: document.getElementById('progress-percentage'),
        countTodo: document.getElementById('count-todo'),
        countInProgress: document.getElementById('count-inprogress'),
        countDone: document.getElementById('count-done'),
        colTodo: document.getElementById('col-todo'),
        colInProgress: document.getElementById('col-inprogress'),
        colDone: document.getElementById('col-done')
    };

    /**
     * Membuat kartu tugas HTML yang dinamis dari satu baris data CSV.
     * Kartu ini akan menampilkan SEMUA data dari baris tersebut.
     * @param {Object} task - Objek yang berisi data satu baris dari CSV.
     * @returns {string} - String HTML untuk satu kartu tugas.
     */
    const createTaskCard = (task) => {
        const description = task[CONFIG.DESCRIPTION_COLUMN] || 'Tidak ada deskripsi';
        const isSubTask = description.trim().startsWith('-');
        const cardClass = isSubTask ? 'sub-task' : 'main-task';
        const cleanDescription = isSubTask ? description.substring(1).trim() : description;

        let detailsHTML = '<div class="task-details-grid">';
        
        // Kunci/kolom yang tidak ingin kita tampilkan di dalam detail kartu
        const excludedKeys = [CONFIG.STATUS_COLUMN, CONFIG.DESCRIPTION_COLUMN, CONFIG.PHASE_COLUMN, 'currentPhase'];

        // Loop melalui semua kolom di data tugas untuk menampilkannya secara dinamis
        for (const key in task) {
            // Hanya tampilkan data jika kolomnya ada isinya dan bukan kolom yang dikecualikan
            if (task.hasOwnProperty(key) && task[key] && !excludedKeys.includes(key)) {
                detailsHTML += `
                    <div class="task-detail-item">
                        <strong>${key}</strong>
                        <span>${task[key]}</span>
                    </div>
                `;
            }
        }
        detailsHTML += '</div>';

        return `
            <div class="task-card ${cardClass} p-3 rounded-md shadow-sm border border-gray-200 hover:shadow-lg">
                <p class="font-medium text-gray-800 text-sm">${cleanDescription}</p>
                ${detailsHTML}
            </div>
        `;
    };
    
    /**
     * Merender daftar tugas ke dalam kontainer yang ditentukan.
     * @param {Array} tasks - Array objek tugas.
     * @param {HTMLElement} container - Elemen DOM tempat tugas akan dirender.
     */
    const renderTasks = (tasks, container) => {
        container.innerHTML = '';
        if (tasks.length === 0) {
            container.innerHTML = '<p class="text-xs text-center text-gray-400 p-4">Tidak ada tugas</p>';
            return;
        }

        let currentPhase = null;
        tasks.forEach(task => {
            // Tampilkan judul fase HANYA jika fase tersebut baru DAN bukan "Lain-lain"
            if (task.currentPhase && task.currentPhase !== currentPhase && task.currentPhase !== 'Lain-lain') {
                currentPhase = task.currentPhase;
                const phaseTitle = document.createElement('h3');
                phaseTitle.className = 'phase-title';
                phaseTitle.textContent = currentPhase;
                container.appendChild(phaseTitle);
            }
            container.innerHTML += createTaskCard(task);
        });
    };

    /**
     * Memproses data mentah dari CSV, mengidentifikasi tahapan dan tugas.
     * @param {Array} rawData - Data mentah dari PapaParse.
     * @returns {Array} - Array tugas yang sudah bersih dan terstruktur.
     */
    const processData = (rawData) => {
        let processedTasks = [];
        let currentPhaseTitle = "Lain-lain"; // Judul default jika tidak ada fase yang ditentukan

        rawData.forEach(row => {
            const phase = row[CONFIG.PHASE_COLUMN];
            const description = row[CONFIG.DESCRIPTION_COLUMN];
            const status = row[CONFIG.STATUS_COLUMN];
            
            // Sebuah baris dianggap sebagai judul Tahapan jika punya nomor Tahapan dan Deskripsi, TAPI tidak punya Status.
            if (phase && description && !status) {
                currentPhaseTitle = `${phase}. ${description}`;
            }
            
            // Sebuah baris dianggap tugas jika punya Status.
            if (status) {
                processedTasks.push({ ...row, currentPhase: currentPhaseTitle });
            }
        });
        return processedTasks;
    };

    /**
     * Memperbarui seluruh dasbor berdasarkan data proyek yang sudah diproses.
     * @param {Array} projectData - Array data proyek.
     */
    const updateDashboard = (projectData = []) => {
        const statusKey = CONFIG.STATUS_COLUMN;
        const todoTasks = projectData.filter(t => t[statusKey] === 'belum dimulai');
        const inProgressTasks = projectData.filter(t => t[statusKey] === 'progress');
        const doneTasks = projectData.filter(t => t[statusKey] === 'complete');
        
        dom.countTodo.textContent = todoTasks.length;
        dom.countInProgress.textContent = inProgressTasks.length;
        dom.countDone.textContent = doneTasks.length;

        const totalTasks = projectData.length;
        const progress = totalTasks > 0 ? Math.round((doneTasks.length / totalTasks) * 100) : 0;
        
        dom.progressBar.style.width = `${progress}%`;
        dom.progressText.textContent = `${progress}% Selesai`;
        
        renderTasks(todoTasks, dom.colTodo);
        renderTasks(inProgressTasks, dom.colInProgress);
        renderTasks(doneTasks, dom.colDone);
    };

    /**
     * Fungsi utama untuk memulai aplikasi.
     */
    const initializeDashboard = () => {
        dom.lastUpdated.textContent = `Data per tanggal: ${new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}`;
        
        Papa.parse('data/tasks.csv', {
            download: true,
            header: true,
            skipEmptyLines: true,
            complete: (results) => {
                const allTasks = processData(results.data);
                updateDashboard(allTasks);
            },
            error: (err) => {
                console.error("Gagal memuat atau memproses file CSV:", err);
                document.getElementById('kanban-board').innerHTML = `<p class="text-center text-red-500 col-span-full">Gagal memuat data. Periksa file 'data/tasks.csv'.</p>`;
            }
        });
    };

    initializeDashboard();
});

