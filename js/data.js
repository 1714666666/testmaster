// 数据管理模块

// 全局数据变量
let questions = [];
let userData = {
    answeredQuestions: {},
    wrongQuestions: [],
    studyDays: new Set(),
    totalStudyTime: 0
};

// 初始化数据
function initializeData() {
    loadData();

    // 检查是否用户主动清空了数据
    const dataCleared = localStorage.getItem('dataCleared');

    // 只有在没有题目且用户没有主动清空数据时才添加默认题目
    if (questions.length === 0 && !dataCleared) {
        addDefaultQuestions();
    }

    updateDashboard();
}

// 添加默认测试题目
function addDefaultQuestions() {
    const defaultQuestions = [
        {
            id: 'test-1',
            title: '什么是边界值测试？',
            content: '边界值测试是一种黑盒测试技术，用于测试输入域边界上的值',
            type: 'single',
            options: ['A. 白盒测试技术', 'B. 黑盒测试技术', 'C. 灰盒测试技术', 'D. 静态测试技术'],
            answer: 'B',
            explanation: '边界值测试是黑盒测试的一种，主要测试输入域的边界值',
            category: '功能测试',
            difficulty: 'easy',
            tags: ['边界值', '黑盒测试'],
            createTime: new Date().toISOString()
        },
        {
            id: 'test-2',
            title: '以下哪些是黑盒测试方法？',
            content: '请选择所有属于黑盒测试方法的选项',
            type: 'multiple',
            options: ['A. 等价类划分', 'B. 边界值分析', 'C. 语句覆盖', 'D. 判定表法'],
            answer: ['A', 'B', 'D'],
            explanation: '等价类划分、边界值分析和判定表法都是黑盒测试方法，语句覆盖是白盒测试方法',
            category: '测试方法',
            difficulty: 'medium',
            tags: ['黑盒测试', '测试方法'],
            createTime: new Date().toISOString()
        },
        {
            id: 'test-3',
            title: '单元测试是由开发人员进行的',
            content: '判断：单元测试通常是由开发人员进行的',
            type: 'judge',
            options: ['正确', '错误'],
            answer: '正确',
            explanation: '单元测试通常由开发人员在开发过程中进行，用于测试代码的最小可测试单元',
            category: '测试类型',
            difficulty: 'easy',
            tags: ['单元测试', '测试角色'],
            createTime: new Date().toISOString()
        },
        {
            id: 'test-4',
            title: 'JavaScript变量声明',
            content: '在JavaScript中，使用 _____ 关键字声明块级作用域变量，使用 _____ 声明常量。',
            type: 'fill',
            options: [],
            answer: ['let', 'const'],
            explanation: 'let用于声明块级作用域变量，const用于声明常量，它们都是ES6引入的新特性',
            category: 'JavaScript',
            difficulty: 'easy',
            tags: ['变量声明', 'ES6'],
            createTime: new Date().toISOString()
        }
    ];

    questions = defaultQuestions;
    saveData();
    console.log('已添加默认测试题目');
}

// 加载数据
function loadData() {
    const savedQuestions = localStorage.getItem('testQuestions');
    const savedUserData = localStorage.getItem('userData');

    if (savedQuestions) {
        try {
            questions = JSON.parse(savedQuestions);
        } catch (e) {
            console.error('加载题目数据失败:', e);
            questions = [];
        }
    }

    if (savedUserData) {
        try {
            const parsed = JSON.parse(savedUserData);
            userData = {
                answeredQuestions: parsed.answeredQuestions || {},
                wrongQuestions: parsed.wrongQuestions || [],
                studyDays: new Set(parsed.studyDays || []),
                totalStudyTime: parsed.totalStudyTime || 0
            };
        } catch (e) {
            console.error('加载用户数据失败:', e);
        }
    }
}

// 保存数据
function saveData() {
    try {
        localStorage.setItem('testQuestions', JSON.stringify(questions));
        localStorage.setItem('userData', JSON.stringify({
            answeredQuestions: userData.answeredQuestions,
            wrongQuestions: userData.wrongQuestions,
            studyDays: Array.from(userData.studyDays),
            totalStudyTime: userData.totalStudyTime
        }));
    } catch (e) {
        console.error('保存数据失败:', e);
        showNotification('保存数据失败，请检查存储空间', 'error');
    }
}

// 添加题目
function addQuestions(newQuestions) {
    if (!Array.isArray(newQuestions)) {
        console.error('题目数据必须是数组格式');
        return false;
    }

    // 为每个题目生成唯一ID
    newQuestions.forEach(question => {
        if (!question.id) {
            question.id = generateId();
        }
    });

    questions = questions.concat(newQuestions);
    saveData();
    refreshAllPages();
    
    showNotification(`成功导入 ${newQuestions.length} 道题目`, 'success');
    return true;
}

// 删除题目
function removeQuestion(questionId) {
    const index = questions.findIndex(q => q.id === questionId);
    if (index > -1) {
        questions.splice(index, 1);
        
        // 同时删除相关的用户数据
        delete userData.answeredQuestions[questionId];
        userData.wrongQuestions = userData.wrongQuestions.filter(id => id !== questionId);
        
        saveData();
        refreshAllPages();
        return true;
    }
    return false;
}

// 记录答题结果
function recordAnswer(questionId, userAnswer, isCorrect, timeSpent) {
    const today = new Date().toDateString();
    userData.studyDays.add(today);
    
    userData.answeredQuestions[questionId] = {
        answer: userAnswer,
        isCorrect: isCorrect,
        timeSpent: timeSpent,
        date: today,
        timestamp: Date.now()
    };

    // 更新错题列表
    if (!isCorrect) {
        if (!userData.wrongQuestions.includes(questionId)) {
            userData.wrongQuestions.push(questionId);
        }
    } else {
        // 如果答对了，从错题列表中移除
        const wrongIndex = userData.wrongQuestions.indexOf(questionId);
        if (wrongIndex > -1) {
            userData.wrongQuestions.splice(wrongIndex, 1);
        }
    }

    saveData();
}

// 获取统计数据
function getStatistics() {
    const totalQuestions = questions.length;
    const answeredQuestions = Object.keys(userData.answeredQuestions).length;
    const correctAnswers = Object.values(userData.answeredQuestions)
        .filter(answer => answer.isCorrect).length;
    const correctRate = answeredQuestions > 0 ? 
        Math.round((correctAnswers / answeredQuestions) * 100) : 0;
    const studyDays = userData.studyDays.size;

    return {
        totalQuestions,
        answeredQuestions,
        correctAnswers,
        correctRate,
        studyDays,
        wrongQuestions: userData.wrongQuestions.length
    };
}

// 获取分类统计
function getCategoryStatistics() {
    const categories = {};
    
    questions.forEach(question => {
        const category = question.category || '未分类';
        if (!categories[category]) {
            categories[category] = {
                total: 0,
                answered: 0,
                correct: 0
            };
        }
        categories[category].total++;
        
        if (userData.answeredQuestions[question.id]) {
            categories[category].answered++;
            if (userData.answeredQuestions[question.id].isCorrect) {
                categories[category].correct++;
            }
        }
    });

    // 计算正确率
    Object.keys(categories).forEach(category => {
        const cat = categories[category];
        cat.correctRate = cat.answered > 0 ? 
            Math.round((cat.correct / cat.answered) * 100) : 0;
    });

    return categories;
}

// 获取所有分类
function getCategories() {
    const categories = new Set();
    questions.forEach(question => {
        if (question.category) {
            categories.add(question.category);
        }
    });
    return Array.from(categories).sort();
}

// 根据条件筛选题目
function filterQuestions(filters = {}) {
    return questions.filter(question => {
        // 分类筛选
        if (filters.category && question.category !== filters.category) {
            return false;
        }
        
        // 难度筛选
        if (filters.difficulty && question.difficulty !== filters.difficulty) {
            return false;
        }
        
        // 关键词搜索
        if (filters.search) {
            const searchTerm = filters.search.toLowerCase();
            const title = (question.title || '').toLowerCase();
            const content = (question.content || '').toLowerCase();
            if (!title.includes(searchTerm) && !content.includes(searchTerm)) {
                return false;
            }
        }
        
        // 答题状态筛选
        if (filters.status) {
            const isAnswered = userData.answeredQuestions[question.id];
            if (filters.status === 'answered' && !isAnswered) {
                return false;
            }
            if (filters.status === 'unanswered' && isAnswered) {
                return false;
            }
            if (filters.status === 'wrong' && !userData.wrongQuestions.includes(question.id)) {
                return false;
            }
        }
        
        return true;
    });
}

// 导出数据
window.exportData = function exportData() {
    const data = {
        questions: questions,
        userData: {
            answeredQuestions: userData.answeredQuestions,
            wrongQuestions: userData.wrongQuestions,
            studyDays: Array.from(userData.studyDays),
            totalStudyTime: userData.totalStudyTime
        },
        exportDate: new Date().toISOString(),
        version: '1.0'
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `testmaster-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showNotification('数据导出成功', 'success');
};

// 导出面试题（仅题库数据）
window.exportQuestions = function exportQuestions() {
    if (questions.length === 0) {
        showNotification('暂无面试题可导出', 'warning');
        return;
    }

    const questionsData = {
        questions: questions,
        exportInfo: {
            totalQuestions: questions.length,
            categories: getCategories(),
            difficulties: [...new Set(questions.map(q => q.difficulty).filter(d => d))],
            exportDate: new Date().toISOString(),
            exportType: 'questions-only'
        },
        version: '1.0'
    };

    const blob = new Blob([JSON.stringify(questionsData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `interview-questions-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showNotification(`成功导出 ${questions.length} 道面试题`, 'success');
};

// 调试：确认函数已定义
console.log('exportQuestions function defined:', typeof window.exportQuestions);

// 刷新所有页面数据
function refreshAllPages() {
    try {
        updateDashboard();

        // 如果当前不在题目练习模式，才更新浏览页面
        if (!singlePracticeMode || !document.getElementById('browseQuestionContainer')) {
            updateBrowsePage();
        }

        updateStatsPage();
        updateManagePage();
        updateCategoryFilters();

        // 如果当前在练习页面，也更新练习页面（但不在显示结果时）
        const currentTab = document.querySelector('.nav-tab.active')?.textContent?.trim();
        const practiceResultVisible = document.getElementById('practiceResult')?.style.display === 'block';
        if (currentTab === '开始练习' && !practiceResultVisible) {
            updatePracticePage();
        }

        // 如果当前在错题回顾页面，也更新错题页面
        if (currentTab === '错题回顾') {
            updateReviewPage();
        }

        console.log('所有页面数据已刷新');
    } catch (error) {
        console.error('刷新页面数据时出错:', error);
    }
}

// 导入面试题（仅题库数据）
window.importQuestions = async function importQuestions() {
    const input = document.getElementById('questionsImportInput');
    const file = input.files[0];

    if (!file) {
        await customModal.alert({
            title: '文件选择',
            message: '请选择要导入的面试题文件',
            type: 'warning'
        });
        return;
    }

    // 检查文件类型
    if (!file.name.toLowerCase().endsWith('.json')) {
        await customModal.alert({
            title: '文件格式错误',
            message: '请选择JSON格式的面试题文件',
            type: 'error'
        });
        return;
    }

    const reader = new FileReader();
    reader.onload = async function(e) {
        try {
            const data = JSON.parse(e.target.result);

            // 验证文件格式
            if (!validateQuestionsFile(data)) {
                await customModal.alert({
                    title: '文件格式错误',
                    message: '文件格式不正确，请选择有效的面试题文件',
                    type: 'error'
                });
                return;
            }

            // 确认导入
            const confirmed = await customModal.confirm({
                title: '确认导入面试题',
                message: `即将导入 ${data.questions.length} 道面试题，是否继续？`,
                type: 'info',
                confirmText: '确认导入',
                cancelText: '取消'
            });

            if (!confirmed) {
                return;
            }

            // 执行导入
            const result = await processQuestionsImport(data);

            if (result.success) {
                // 更新所有页面
                refreshAllPages();

                await customModal.alert({
                    title: '导入成功',
                    message: `成功导入 ${result.imported} 道面试题${result.duplicates > 0 ? `，跳过 ${result.duplicates} 道重复题目` : ''}`,
                    type: 'success'
                });

                // 清空文件选择
                input.value = '';
            } else {
                await customModal.alert({
                    title: '导入失败',
                    message: result.error || '导入过程中发生错误',
                    type: 'error'
                });
            }

        } catch (error) {
            console.error('导入面试题失败:', error);
            await customModal.alert({
                title: '导入失败',
                message: '文件解析失败，请检查文件格式是否正确',
                type: 'error'
            });
        }
    };

    reader.readAsText(file);
};

// 验证面试题文件格式
function validateQuestionsFile(data) {
    // 检查基本结构
    if (!data || typeof data !== 'object') {
        return false;
    }

    // 检查是否有questions数组
    if (!Array.isArray(data.questions)) {
        return false;
    }

    // 检查是否是面试题导出文件
    if (data.exportInfo && data.exportInfo.exportType !== 'questions-only') {
        return false;
    }

    // 验证题目格式
    for (const question of data.questions) {
        if (!validateQuestionFormat(question)) {
            return false;
        }
    }

    return true;
}

// 验证单个题目格式
function validateQuestionFormat(question) {
    // 必需字段检查
    if (!question.id || !question.title || !question.content) {
        return false;
    }

    // 选择题必须有选项和正确答案
    if ((question.type === 'single' || question.type === 'multiple') || !question.type) {
        if (!Array.isArray(question.options) || question.options.length === 0) {
            return false;
        }
        if (!question.correctAnswer && !question.answer) {
            return false;
        }
    }

    // 填空题必须有答案
    if (question.type === 'fill') {
        if (!question.answer && !question.correctAnswer) {
            return false;
        }
    }

    return true;
}

// 处理面试题导入
async function processQuestionsImport(data) {
    try {
        const importQuestions = data.questions;
        let imported = 0;
        let duplicates = 0;

        // 创建现有题目ID的集合，用于快速查重
        const existingIds = new Set(questions.map(q => q.id));

        for (const question of importQuestions) {
            // 检查是否重复
            if (existingIds.has(question.id)) {
                duplicates++;
                continue;
            }

            // 确保题目有必要的字段
            const processedQuestion = {
                id: question.id,
                title: question.title || '',
                content: question.content || '',
                type: question.type || 'single',
                options: question.options || [],
                answer: question.answer || question.correctAnswer || '',  // 优先使用answer字段，兼容correctAnswer
                explanation: question.explanation || '',
                category: question.category || '未分类',
                difficulty: question.difficulty || 'medium',
                tags: question.tags || [],
                createTime: question.createTime || new Date().toISOString()
            };

            // 添加到题库
            questions.push(processedQuestion);
            existingIds.add(question.id);
            imported++;
        }

        // 保存数据
        if (imported > 0) {
            saveData();
        }

        return {
            success: true,
            imported: imported,
            duplicates: duplicates
        };

    } catch (error) {
        console.error('处理面试题导入失败:', error);
        return {
            success: false,
            error: '处理导入数据时发生错误'
        };
    }
}

// 导入数据
window.importData = function importData() {
    const input = document.getElementById('restoreInput');
    const file = input.files[0];
    
    if (!file) {
        showNotification('请选择要导入的文件', 'warning');
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            
            if (data.questions && data.userData) {
                questions = data.questions;
                userData = {
                    answeredQuestions: data.userData.answeredQuestions || {},
                    wrongQuestions: data.userData.wrongQuestions || [],
                    studyDays: new Set(data.userData.studyDays || []),
                    totalStudyTime: data.userData.totalStudyTime || 0
                };
                
                saveData();
                refreshAllPages();
                
                showNotification('数据导入成功', 'success');
            } else {
                showNotification('文件格式不正确', 'error');
            }
        } catch (error) {
            console.error('导入数据失败:', error);
            showNotification('导入数据失败，请检查文件格式', 'error');
        }
    };
    
    reader.readAsText(file);
};

// 清空所有数据
window.clearAllData = async function clearAllData() {
    const confirmed = await customModal.confirm({
        title: '清空数据确认',
        message: '确定要清空所有数据吗？此操作将删除所有面试题和学习记录，且不可恢复！',
        type: 'error',
        confirmText: '确定清空',
        cancelText: '取消'
    });

    if (confirmed) {
        questions = [];
        userData = {
            answeredQuestions: {},
            wrongQuestions: [],
            studyDays: new Set(),
            totalStudyTime: 0
        };

        localStorage.removeItem('testQuestions');
        localStorage.removeItem('userData');

        // 添加清空标记，防止重新加载默认题目
        localStorage.setItem('dataCleared', 'true');

        refreshAllPages();

        showNotification('所有数据已清空', 'success');
    }
};

// 恢复默认题目
window.restoreDefaultQuestions = async function restoreDefaultQuestions() {
    const confirmed = await customModal.confirm({
        title: '恢复默认题目',
        message: '确定要添加系统默认题目吗？这将添加3道测试题目到您的题库中。',
        type: 'info',
        confirmText: '确定添加',
        cancelText: '取消'
    });

    if (confirmed) {
        // 移除清空标记
        localStorage.removeItem('dataCleared');

        // 添加默认题目
        addDefaultQuestions();

        refreshAllPages();

        showNotification('默认题目已添加', 'success');
    }
};

// 获取存储信息
function getStorageInfo() {
    const questionsSize = new Blob([JSON.stringify(questions)]).size;
    const userDataSize = new Blob([JSON.stringify(userData)]).size;
    const totalSize = questionsSize + userDataSize;
    
    return {
        questionsCount: questions.length,
        answeredCount: Object.keys(userData.answeredQuestions).length,
        wrongCount: userData.wrongQuestions.length,
        totalSize: (totalSize / 1024).toFixed(2) + ' KB'
    };
}
