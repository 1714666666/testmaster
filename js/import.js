// 导入功能模块

// 处理文件选择
function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) {
        processFile(file);
    }
}

// 处理文件拖拽
function setupDragAndDrop() {
    const dropZone = document.getElementById('dropZone');
    
    if (!dropZone) return;

    dropZone.addEventListener('dragover', function(e) {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', function(e) {
        e.preventDefault();
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', function(e) {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            processFile(files[0]);
        }
    });
}

// 处理文件
function processFile(file) {
    const fileName = file.name.toLowerCase();
    const resultDiv = document.getElementById('importResult');
    
    resultDiv.style.display = 'block';
    resultDiv.innerHTML = `
        <div class="card">
            <div style="text-align: center;">
                <i class="fas fa-spinner fa-spin" style="font-size: 2rem; color: var(--primary-color); margin-bottom: var(--spacing-md);"></i>
                <p>正在处理文件：${file.name}</p>
            </div>
        </div>
    `;

    if (fileName.endsWith('.json')) {
        processJSONFile(file);
    } else if (fileName.endsWith('.csv')) {
        processCSVFile(file);
    } else if (fileName.endsWith('.xlsx')) {
        processExcelFile(file);
    } else {
        showImportError('不支持的文件格式。请选择 JSON、CSV 或 Excel 文件。');
    }
}

// 处理JSON文件
function processJSONFile(file) {
    const reader = new FileReader();
    reader.onload = async function(e) {
        try {
            const data = JSON.parse(e.target.result);
            const newQuestions = Array.isArray(data) ? data : [data];

            if (validateQuestions(newQuestions)) {
                // 为题目生成ID
                newQuestions.forEach(question => {
                    if (!question.id) {
                        question.id = generateId();
                    }
                });

                // 直接导入，不进行AI分析
                addQuestions(newQuestions);
                showImportSuccess(newQuestions.length);
            } else {
                showImportError('JSON文件格式不正确，请检查数据结构。');
            }
        } catch (error) {
            console.error('JSON解析错误:', error);
            showImportError('JSON文件解析失败，请检查文件格式。');
        }
    };
    reader.readAsText(file);
}

// 处理CSV文件
function processCSVFile(file) {
    Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: async function(results) {
            try {
                const newQuestions = results.data.map(row => convertCSVRowToQuestion(row));

                if (validateQuestions(newQuestions)) {
                    // 如果AI服务可用，进行AI增强处理
                    if (aiService && aiService.isAvailable) {
                        const aiResults = await aiContentManager.enhanceImportProcess(newQuestions);

                        if (aiResults.duplicates.length > 0 || aiResults.classifications.length > 0 || aiResults.difficulties.length > 0) {
                            aiContentManager.setPendingQuestions(aiResults.questions);
                            aiContentManager.showImportAnalysisResults(aiResults);
                            return;
                        } else {
                            addQuestions(aiResults.questions);
                            showImportSuccess(aiResults.questions.length);
                        }
                    } else {
                        addQuestions(newQuestions);
                        showImportSuccess(newQuestions.length);
                    }
                } else {
                    showImportError('CSV文件格式不正确，请检查数据结构。');
                }
            } catch (error) {
                console.error('CSV处理错误:', error);
                showImportError('CSV文件处理失败，请检查文件格式。');
            }
        },
        error: function(error) {
            console.error('CSV解析错误:', error);
            showImportError('CSV文件解析失败，请检查文件格式。');
        }
    });
}

// 处理Excel文件
function processExcelFile(file) {
    const reader = new FileReader();
    reader.onload = async function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            const jsonData = XLSX.utils.sheet_to_json(worksheet);

            const newQuestions = jsonData.map(row => convertCSVRowToQuestion(row));

            if (validateQuestions(newQuestions)) {
                // 直接导入，不进行AI分析
                addQuestions(newQuestions);
                showImportSuccess(newQuestions.length);
            } else {
                showImportError('Excel文件格式不正确，请检查数据结构。');
            }
        } catch (error) {
            console.error('Excel处理错误:', error);
            showImportError('Excel文件处理失败，请检查文件格式。');
        }
    };
    reader.readAsArrayBuffer(file);
}

// 将CSV行转换为题目对象
function convertCSVRowToQuestion(row) {
    const question = {
        id: generateId(),
        title: row.title || row['题目标题'] || '',
        content: row.content || row['题目内容'] || '',
        type: row.type || row['题目类型'] || 'single',
        answer: row.answer || row['正确答案'] || '',
        explanation: row.explanation || row['解析'] || '',
        category: row.category || row['分类'] || '未分类',
        difficulty: row.difficulty || row['难度'] || 'medium',
        tags: []
    };

    // 处理选项
    if (row.options || row['选项']) {
        const optionsStr = row.options || row['选项'];
        question.options = optionsStr.split('|').map(opt => opt.trim());
    } else {
        // 从单独的选项列中构建选项数组
        question.options = [];
        ['A', 'B', 'C', 'D', 'E', 'F'].forEach(letter => {
            const option = row[`option${letter}`] || row[`选项${letter}`];
            if (option) {
                question.options.push(`${letter}. ${option}`);
            }
        });
    }

    // 处理标签
    if (row.tags || row['标签']) {
        const tagsStr = row.tags || row['标签'];
        question.tags = tagsStr.split('|').map(tag => tag.trim()).filter(tag => tag);
    }

    // 处理多选题答案
    if (question.type === 'multiple' && typeof question.answer === 'string') {
        question.answer = question.answer.split(',').map(ans => ans.trim());
    }

    return question;
}

// 验证题目数据
function validateQuestions(questions) {
    if (!Array.isArray(questions) || questions.length === 0) {
        return false;
    }

    return questions.every(question => {
        return question.title &&
               question.type &&
               ['single', 'multiple', 'judge', 'fill'].includes(question.type) &&
               question.answer !== undefined;
    });
}

// 显示导入成功
function showImportSuccess(count) {
    const resultDiv = document.getElementById('importResult');
    resultDiv.innerHTML = `
        <div class="card" style="border-color: var(--success-color);">
            <div style="text-align: center;">
                <i class="fas fa-check-circle" style="font-size: 2rem; color: var(--success-color); margin-bottom: var(--spacing-md);"></i>
                <h3 style="color: var(--success-color); margin-bottom: var(--spacing-sm);">导入成功！</h3>
                <p>成功导入 <strong>${count}</strong> 道题目</p>
                <div style="margin-top: var(--spacing-md);">
                    <button class="btn btn-primary" onclick="showTab('browse')">
                        <i class="fas fa-list"></i> 查看题库
                    </button>
                    <button class="btn btn-secondary" onclick="showTab('practice')">
                        <i class="fas fa-play"></i> 开始练习
                    </button>
                </div>
            </div>
        </div>
    `;
}

// 显示导入错误
function showImportError(message) {
    const resultDiv = document.getElementById('importResult');
    resultDiv.innerHTML = `
        <div class="card" style="border-color: var(--error-color);">
            <div style="text-align: center;">
                <i class="fas fa-exclamation-triangle" style="font-size: 2rem; color: var(--error-color); margin-bottom: var(--spacing-md);"></i>
                <h3 style="color: var(--error-color); margin-bottom: var(--spacing-sm);">导入失败</h3>
                <p>${message}</p>
                <div style="margin-top: var(--spacing-md);">
                    <button class="btn btn-secondary" onclick="document.getElementById('importResult').style.display='none'">
                        <i class="fas fa-times"></i> 关闭
                    </button>
                </div>
            </div>
        </div>
    `;
}

// 下载模板文件
function downloadTemplate(type) {
    if (type === 'json') {
        const template = [
            {
                "title": "什么是边界值测试？",
                "content": "边界值测试是一种黑盒测试技术，用于测试输入域边界上的值",
                "type": "single",
                "options": ["A. 白盒测试技术", "B. 黑盒测试技术", "C. 灰盒测试技术", "D. 静态测试技术"],
                "answer": "B",
                "explanation": "边界值测试是黑盒测试的一种，主要测试输入域的边界值",
                "category": "功能测试",
                "difficulty": "easy",
                "tags": ["边界值", "黑盒测试"]
            },
            {
                "title": "以下哪些是黑盒测试方法？",
                "content": "请选择所有属于黑盒测试方法的选项",
                "type": "multiple",
                "options": ["A. 等价类划分", "B. 边界值分析", "C. 语句覆盖", "D. 判定表法"],
                "answer": ["A", "B", "D"],
                "explanation": "等价类划分、边界值分析和判定表法都是黑盒测试方法",
                "category": "测试方法",
                "difficulty": "medium",
                "tags": ["黑盒测试", "测试方法"]
            },
            {
                "title": "单元测试是由开发人员进行的",
                "content": "判断：单元测试通常是由开发人员进行的",
                "type": "judge",
                "options": [],
                "answer": "true",
                "explanation": "单元测试通常由开发人员在开发过程中进行",
                "category": "测试类型",
                "difficulty": "easy",
                "tags": ["单元测试", "测试角色"]
            },
            {
                "title": "JavaScript变量声明",
                "content": "在JavaScript中，使用 _____ 关键字声明块级作用域变量，使用 _____ 声明常量。",
                "type": "fill",
                "options": [],
                "answer": ["let", "const"],
                "explanation": "let用于声明块级作用域变量，const用于声明常量",
                "category": "JavaScript",
                "difficulty": "easy",
                "tags": ["变量声明", "ES6"]
            }
        ];

        const blob = new Blob([JSON.stringify(template, null, 2)], { type: 'application/json' });
        downloadFile(blob, 'testmaster-template.json');
    } else if (type === 'csv') {
        const csvContent = `title,content,type,options,answer,explanation,category,difficulty,tags
什么是边界值测试？,边界值测试是一种黑盒测试技术,single,A. 白盒测试技术|B. 黑盒测试技术|C. 灰盒测试技术,B,边界值测试是黑盒测试的一种,功能测试,easy,边界值|黑盒测试
以下哪些是黑盒测试方法？,请选择所有属于黑盒测试方法的选项,multiple,A. 等价类划分|B. 边界值分析|C. 语句覆盖|D. 判定表法,"A,B,D",等价类划分、边界值分析和判定表法都是黑盒测试方法,测试方法,medium,黑盒测试|测试方法
单元测试是由开发人员进行的,判断：单元测试通常是由开发人员进行的,judge,,true,单元测试通常由开发人员在开发过程中进行,测试类型,easy,单元测试|测试角色`;

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        downloadFile(blob, 'testmaster-template.csv');
    }
}

// 下载文件
function downloadFile(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showNotification(`${filename} 下载成功`, 'success');
}

// 初始化导入功能
function initializeImport() {
    setupDragAndDrop();
}
