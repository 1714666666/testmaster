// 主应用逻辑

// 当前活动的标签页
let currentTab = 'dashboard';

// 练习相关变量（需要在全局作用域中访问）
let currentPracticeQuestions = [];
let currentQuestionIndex = 0;
let userAnswers = {};
let practiceStartTime = 0;
let practiceTimer = null;
let singlePracticeMode = false;
let singleQuestion = null;
let singleQuestionAnswer = null;

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

// 初始化应用
function initializeApp() {
    // 初始化数据
    initializeData();

    // 初始化各个模块
    initializeImport();
    initializePractice();

    // 设置交互效果
    setupInteractiveEffects();

    // 设置页面离开确认
    setupPageLeaveConfirmation();

    // 初始化页面内容
    updateDashboard();
    updateBrowsePage();
    updateReviewPage();
    updateStatsPage();
    updateManagePage();

    // 数字动画
    setTimeout(() => {
        animateStatNumbers();
    }, 500);
}

// 显示指定标签页
async function showTab(tabName) {
    // 检查是否需要确认离开练习
    const canSwitch = await showTabSwitchConfirmation(tabName);
    if (!canSwitch) {
        return;
    }

    // 隐藏所有标签页内容
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // 移除所有导航标签的活动状态
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // 显示指定标签页
    const targetTab = document.getElementById(tabName);
    if (targetTab) {
        targetTab.classList.add('active');
    }
    
    // 激活对应的导航标签
    const navTab = document.querySelector(`.nav-tab[onclick="showTab('${tabName}')"]`);
    if (navTab) {
        navTab.classList.add('active');
    }
    
    // 更新当前标签页
    currentTab = tabName;
    
    // 滚动到顶部
    window.scrollTo({ top: 0, behavior: 'smooth' });
    
    // 根据标签页更新内容
    switch (tabName) {
        case 'dashboard':
            updateDashboard();
            setTimeout(() => animateStatNumbers(), 300);
            break;
        case 'browse':
            updateBrowsePage();
            break;
        case 'practice':
            updatePracticePage();
            break;
        case 'review':
            updateReviewPage();
            break;
        case 'stats':
            updateStatsPage();
            break;
        case 'manage':
            updateManagePage();
            break;
    }
}

// 更新首页仪表板
function updateDashboard() {
    const stats = getStatistics();
    
    document.getElementById('totalQuestions').textContent = stats.totalQuestions;
    document.getElementById('answeredQuestions').textContent = stats.answeredQuestions;
    document.getElementById('correctRate').textContent = stats.correctRate + '%';
    document.getElementById('studyDays').textContent = stats.studyDays;
}

// 数字动画
function animateStatNumbers() {
    const statNumbers = document.querySelectorAll('#dashboard .stat-number');
    statNumbers.forEach(stat => {
        const finalValue = stat.textContent;
        stat.textContent = '0';
        animateNumber(stat, 0, parseInt(finalValue) || finalValue, 1000);
    });
}

// 更新题库浏览页面
function updateBrowsePage() {
    const browseContent = document.getElementById('browseContent');
    if (!browseContent) return;

    // 清除题目练习状态
    singlePracticeMode = false;
    isPracticeInProgress = false;
    singleQuestion = null;
    singleQuestionAnswer = null;
    
    browseContent.innerHTML = `
        <div class="filter-section">
            <select id="browseCategoryFilter" class="filter-select" onchange="filterBrowseQuestions()">
                <option value="">全部分类</option>
                ${getCategories().map(cat => `<option value="${cat}">${cat}</option>`).join('')}
            </select>
            <select id="browseDifficultyFilter" class="filter-select" onchange="filterBrowseQuestions()">
                <option value="">全部难度</option>
                <option value="easy">简单</option>
                <option value="medium">中等</option>
                <option value="hard">困难</option>
            </select>
            <input type="text" id="browseSearchInput" class="search-input" placeholder="搜索题目..." onkeyup="filterBrowseQuestions()">
            <button class="btn btn-secondary" onclick="filterBrowseQuestions()">
                <i class="fas fa-search"></i> 搜索
            </button>
            <button class="btn btn-secondary" onclick="clearBrowseFilters()">
                <i class="fas fa-times"></i> 清除
            </button>
        </div>

        <div style="margin-bottom: var(--spacing-lg); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: var(--spacing-md);">
            <div id="questionCount" style="color: var(--text-secondary);">共 ${questions.length} 道题目</div>
            <div>
                <button class="btn btn-secondary" onclick="toggleQuestionDetails()">
                    <i class="fas fa-eye" id="toggleIcon"></i> <span id="toggleText">显示详情</span>
                </button>
            </div>
        </div>

        <div id="questionsList">
            ${renderQuestionsList(questions)}
        </div>

        <div id="pagination" style="text-align: center; margin-top: var(--spacing-xl);"></div>
    `;
}

// 渲染题目列表
function renderQuestionsList(questionList) {
    if (questionList.length === 0) {
        return `
            <div class="card" style="text-align: center; padding: var(--spacing-2xl);">
                <i class="fas fa-inbox" style="font-size: 3rem; color: var(--text-muted); margin-bottom: var(--spacing-md);"></i>
                <h3 style="color: var(--text-muted); margin-bottom: var(--spacing-sm);">暂无题目</h3>
                <p style="color: var(--text-secondary); margin-bottom: var(--spacing-lg);">请先导入题库数据</p>
                <button class="btn btn-primary" onclick="showTab('import')">
                    <i class="fas fa-upload"></i> 导入题库
                </button>
            </div>
        `;
    }

    return questionList.map((question, index) => {
        const isAnswered = userData.answeredQuestions[question.id];
        const isWrong = userData.wrongQuestions.includes(question.id);
        const questionNumber = index + 1;

        return `
            <div class="question-card ${isWrong ? 'wrong-question' : ''}">
                <div class="question-header">
                    <div class="question-meta">
                        <span style="background: var(--primary-color); color: white; padding: var(--spacing-xs) var(--spacing-sm); border-radius: var(--radius-sm); font-size: 0.8rem; font-weight: 600;">#${questionNumber}</span>
                        <span class="tag ${getQuestionTypeClass(question.type)}">${getQuestionTypeName(question.type)}</span>
                        <span class="tag ${getDifficultyClass(question.difficulty)}">${getDifficultyName(question.difficulty)}</span>
                        <span class="tag">${question.category || '未分类'}</span>
                        ${question.tags ? question.tags.map(tag => `<span class="tag">${tag}</span>`).join('') : ''}
                        ${isWrong ? '<i class="fas fa-times-circle" style="color: var(--error-color);"></i>' :
                          (isAnswered ? '<i class="fas fa-check-circle" style="color: var(--success-color);"></i>' : '')}
                    </div>
                    <button class="btn btn-primary" onclick="showQuestionInBrowse('${question.id}')">
                        <i class="fas fa-play"></i> 考试此题
                    </button>
                </div>
                <h3 class="question-title">${question.title}</h3>
                <p class="question-content">${question.content}</p>
                <div class="options question-details" style="display: none;">
                    ${question.options ? question.options.map(option => `
                        <div class="option">
                            <span>${option}</span>
                        </div>
                    `).join('') : ''}
                </div>
            </div>
        `;
    }).join('');
}

// 筛选题目
function filterBrowseQuestions() {
    const category = document.getElementById('browseCategoryFilter')?.value || '';
    const difficulty = document.getElementById('browseDifficultyFilter')?.value || '';
    const search = document.getElementById('browseSearchInput')?.value || '';

    const filteredQuestions = filterQuestions({
        category: category,
        difficulty: difficulty,
        search: search
    });

    document.getElementById('questionCount').textContent = `共 ${filteredQuestions.length} 道题目`;
    document.getElementById('questionsList').innerHTML = renderQuestionsList(filteredQuestions);
}

// 清除筛选
function clearBrowseFilters() {
    document.getElementById('browseCategoryFilter').value = '';
    document.getElementById('browseDifficultyFilter').value = '';
    document.getElementById('browseSearchInput').value = '';
    filterBrowseQuestions();
}

// 切换题目详情显示
function toggleQuestionDetails() {
    const details = document.querySelectorAll('.question-details');
    const toggleIcon = document.getElementById('toggleIcon');
    const toggleText = document.getElementById('toggleText');
    
    const isVisible = details[0]?.style.display !== 'none';
    
    details.forEach(detail => {
        detail.style.display = isVisible ? 'none' : 'block';
    });
    
    if (toggleIcon && toggleText) {
        toggleIcon.className = isVisible ? 'fas fa-eye' : 'fas fa-eye-slash';
        toggleText.textContent = isVisible ? '显示详情' : '隐藏详情';
    }
}

// 更新错题回顾页面
function updateReviewPage() {
    const reviewContent = document.getElementById('reviewContent');
    if (!reviewContent) return;
    
    const wrongQuestions = userData.wrongQuestions.map(id => 
        questions.find(q => q.id === id)
    ).filter(q => q);
    
    reviewContent.innerHTML = `
        <div class="card" style="margin-bottom: var(--spacing-xl);">
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <div>
                    <h3 style="color: var(--text-primary); margin-bottom: var(--spacing-xs);">错题统计</h3>
                    <p style="color: var(--text-secondary);">共有 <strong style="color: var(--error-color);">${wrongQuestions.length}</strong> 道错题需要复习</p>
                    ${wrongQuestions.length > 0 ? `
                        <p style="color: var(--text-muted); font-size: 0.85rem; margin-top: var(--spacing-xs);">
                            <i class="fas fa-info-circle"></i>
                            点击"标记掌握"可将题目移出错题列表。如果再次答错，题目会重新加入错题列表。
                        </p>
                    ` : ''}
                </div>
                <button class="btn btn-primary btn-large" onclick="startReview()" ${wrongQuestions.length === 0 ? 'disabled' : ''}>
                    <i class="fas fa-play"></i> 开始复习
                </button>
            </div>
        </div>

        <div id="wrongQuestionsList">
            ${renderWrongQuestionsList(wrongQuestions)}
        </div>
    `;
}

// 渲染错题列表
function renderWrongQuestionsList(wrongQuestions) {
    if (wrongQuestions.length === 0) {
        return `
            <div class="card" style="text-align: center; padding: var(--spacing-2xl);">
                <i class="fas fa-smile" style="font-size: 3rem; color: var(--success-color); margin-bottom: var(--spacing-md);"></i>
                <h3 style="color: var(--success-color); margin-bottom: var(--spacing-sm);">太棒了！</h3>
                <p style="color: var(--text-secondary);">目前没有错题需要复习</p>
            </div>
        `;
    }

    return wrongQuestions.map(question => {
        const userAnswer = userData.answeredQuestions[question.id];
        
        return `
            <div class="question-card" style="border-left: 4px solid var(--error-color);">
                <div class="question-header">
                    <div class="question-meta">
                        <span class="tag ${getQuestionTypeClass(question.type)}">${getQuestionTypeName(question.type)}</span>
                        <span class="tag ${getDifficultyClass(question.difficulty)}">${getDifficultyName(question.difficulty)}</span>
                        <span class="tag">${question.category || '未分类'}</span>
                        <span style="color: var(--text-muted); font-size: 0.8rem;">${userAnswer ? new Date(userAnswer.timestamp).toLocaleDateString() : ''}</span>
                    </div>
                    <button class="btn btn-success" onclick="markAsLearned('${question.id}')" title="标记为已掌握，将从错题列表中移除">
                        <i class="fas fa-check"></i> 标记掌握
                    </button>
                </div>
                <h3 class="question-title">${question.title}</h3>
                <p class="question-content">${question.content}</p>
                
                <div style="background: var(--secondary-color); padding: var(--spacing-md); border-radius: var(--radius-md); margin: var(--spacing-md) 0;">
                    <div style="margin-bottom: var(--spacing-sm);">
                        <span style="color: var(--error-color); font-weight: 600;">您的答案：</span>
                        <span>${userAnswer ? formatAnswerDisplay(userAnswer.answer, question.type) : '未答题'}</span>
                    </div>
                    <div style="margin-bottom: var(--spacing-sm);">
                        <span style="color: var(--success-color); font-weight: 600;">正确答案：</span>
                        <span>${formatAnswerDisplay(question.answer, question.type)}</span>
                    </div>
                    ${question.explanation ? `
                        <div style="color: var(--text-secondary); font-size: 0.9rem; line-height: 1.5;">
                            <strong>解析：</strong>${question.explanation}
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

// 标记为已掌握
function markAsLearned(questionId) {
    const index = userData.wrongQuestions.indexOf(questionId);
    if (index > -1) {
        userData.wrongQuestions.splice(index, 1);
        saveData();
        updateReviewPage();
        showNotification('已标记为掌握，题目已从错题列表移除', 'success');

        // 更新仪表板和统计页面
        updateDashboard();
        updateStatsPage();
    }
}

// 在题目浏览页面显示题目（不跳转页面）
function showQuestionInBrowse(questionId) {
    const question = questions.find(q => q.id === questionId);
    if (!question) {
        console.error('题目不存在:', questionId);
        showNotification('题目不存在', 'error');
        return;
    }

    // 设置单题考试模式
    singleQuestion = question;
    singleQuestionAnswer = null;
    singlePracticeMode = true;
    isPracticeInProgress = true;

    // 在当前页面显示题目详情
    showQuestionDetailInBrowse();
}

// 在题目浏览页面显示题目详情
function showQuestionDetailInBrowse() {
    const browseContent = document.getElementById('browseContent');
    if (!browseContent || !singleQuestion) return;

    browseContent.innerHTML = `
        <div class="card">
            <div style="margin-bottom: var(--spacing-lg);">
                <button class="btn btn-secondary" onclick="updateBrowsePage()" style="margin-bottom: var(--spacing-md);">
                    <i class="fas fa-arrow-left"></i> 返回题目列表
                </button>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <h3 style="color: var(--primary-color); margin: 0;">题目考试</h3>
                    <div style="color: var(--text-secondary); font-size: 0.9rem;">
                        ${getCurrentQuestionProgress()}
                    </div>
                </div>
            </div>

            <div id="browseQuestionContainer">
                ${renderBrowseQuestionContent()}
            </div>

            <div style="text-align: center; margin-top: var(--spacing-lg);" id="browseSubmitArea">
                <button class="btn btn-primary btn-large" onclick="submitBrowseAnswer()" id="submitBrowseBtn">
                    <i class="fas fa-check"></i> 提交答案
                </button>
            </div>
        </div>

        <div id="browseQuestionResult" style="display: none; margin-top: var(--spacing-lg);">
            <!-- 结果将通过JavaScript生成 -->
        </div>
    `;
}

// 渲染题目浏览页面的题目内容
function renderBrowseQuestionContent() {
    if (!singleQuestion) return '';

    const question = singleQuestion;
    let optionsHtml = '';

    if (question.type === 'single') {
        optionsHtml = question.options.map((option, index) => {
            const isSelected = singleQuestionAnswer === option;
            return `
                <div class="option ${isSelected ? 'selected' : ''}" onclick="selectBrowseOption('${question.id}', '${option}', 'single')">
                    <input type="radio" name="browseQ${question.id}" value="${option}" ${isSelected ? 'checked' : ''}>
                    <label style="cursor: pointer; margin-left: var(--spacing-sm);">${option}</label>
                </div>
            `;
        }).join('');
    } else if (question.type === 'multiple') {
        optionsHtml = question.options.map((option, index) => {
            const isSelected = Array.isArray(singleQuestionAnswer) && singleQuestionAnswer.includes(option);
            return `
                <div class="option ${isSelected ? 'selected' : ''}" onclick="selectBrowseOption('${question.id}', '${option}', 'multiple')">
                    <input type="checkbox" name="browseQ${question.id}" value="${option}" ${isSelected ? 'checked' : ''}>
                    <label style="cursor: pointer; margin-left: var(--spacing-sm);">${option}</label>
                </div>
            `;
        }).join('');
    } else if (question.type === 'judge') {
        optionsHtml = `
            <div class="option ${singleQuestionAnswer === '正确' ? 'selected' : ''}" onclick="selectBrowseOption('${question.id}', '正确', 'judge')">
                <input type="radio" name="browseQ${question.id}" value="正确" ${singleQuestionAnswer === '正确' ? 'checked' : ''}>
                <label style="cursor: pointer; margin-left: var(--spacing-sm);">正确</label>
            </div>
            <div class="option ${singleQuestionAnswer === '错误' ? 'selected' : ''}" onclick="selectBrowseOption('${question.id}', '错误', 'judge')">
                <input type="radio" name="browseQ${question.id}" value="错误" ${singleQuestionAnswer === '错误' ? 'checked' : ''}>
                <label style="cursor: pointer; margin-left: var(--spacing-sm);">错误</label>
            </div>
        `;
    }

    return `
        <div class="question-detail">
            <div class="question-meta" style="margin-bottom: var(--spacing-md);">
                <span class="tag ${getQuestionTypeClass(question.type)}">${getQuestionTypeName(question.type)}</span>
                <span class="tag ${getDifficultyClass(question.difficulty)}">${getDifficultyName(question.difficulty)}</span>
                <span class="tag">${question.category || '未分类'}</span>
            </div>
            <h3 style="color: var(--text-primary); margin-bottom: var(--spacing-md);">${question.title}</h3>
            <p style="color: var(--text-secondary); margin-bottom: var(--spacing-lg); line-height: 1.6;">${question.content}</p>
            ${optionsHtml}
        </div>
    `;
}

// 题目浏览页面选项选择函数
function selectBrowseOption(questionId, option, type) {
    if (type === 'multiple') {
        if (!Array.isArray(singleQuestionAnswer)) {
            singleQuestionAnswer = [];
        }
        const index = singleQuestionAnswer.indexOf(option);
        if (index > -1) {
            singleQuestionAnswer.splice(index, 1);
        } else {
            singleQuestionAnswer.push(option);
        }
    } else {
        singleQuestionAnswer = option;
    }

    // 重新渲染题目内容
    const container = document.getElementById('browseQuestionContainer');
    if (container) {
        container.innerHTML = renderBrowseQuestionContent();
    }
}

// 提交题目浏览页面的答案
function submitBrowseAnswer() {
    if (!singleQuestionAnswer ||
        (Array.isArray(singleQuestionAnswer) && singleQuestionAnswer.length === 0)) {
        showNotification('请选择答案', 'warning');
        return;
    }

    showBrowseQuestionResult();
}

// 显示题目浏览页面的结果
function showBrowseQuestionResult() {
    const resultContainer = document.getElementById('browseQuestionResult');
    if (!resultContainer) {
        console.error('浏览页面结果容器未找到');
        return;
    }
    if (!singleQuestion) {
        console.error('单题数据未找到');
        return;
    }



    // 判断答案是否正确
    let isCorrect = false;
    const correctAnswer = singleQuestion.answer || singleQuestion.correctAnswer;



    if (!correctAnswer) {
        console.error('题目没有正确答案！');
        isCorrect = false;
    } else {
        // 使用统一的答案比较逻辑
        if (singleQuestion.type === 'judge') {
            // 判断题：使用标准化比较
            isCorrect = compareJudgeAnswers(singleQuestionAnswer, correctAnswer);
        } else if (singleQuestion.type === 'single') {
            // 单选题：提取字母进行比较
            const correctLetter = extractOptionLetter(correctAnswer);
            const userLetter = extractOptionLetter(singleQuestionAnswer);
            isCorrect = correctLetter === userLetter;
        } else if (singleQuestion.type === 'multiple') {
            // 多选题：提取字母数组进行比较
            const correctAnswers = Array.isArray(correctAnswer) ? correctAnswer : [correctAnswer];
            const userAnswers = Array.isArray(singleQuestionAnswer) ? singleQuestionAnswer : [singleQuestionAnswer];

            const correctLetters = correctAnswers.map(ans => extractOptionLetter(ans)).sort();
            const userLetters = userAnswers.map(ans => extractOptionLetter(ans)).sort();

            isCorrect = correctLetters.length === userLetters.length &&
                       correctLetters.every((letter, index) => letter === userLetters[index]);
        } else if (singleQuestion.type === 'fill') {
            // 填空题：使用填空题比较逻辑
            const userAnswers = Array.isArray(singleQuestionAnswer) ? singleQuestionAnswer : [singleQuestionAnswer];
            const correctAnswers = Array.isArray(correctAnswer) ? correctAnswer : [correctAnswer];
            isCorrect = compareFillAnswers(userAnswers, correctAnswers);
        }
    }



    // 记录答题结果
    recordAnswer(singleQuestion.id, singleQuestionAnswer, isCorrect, 0);

    // 显示结果
    resultContainer.style.display = 'block';
    resultContainer.innerHTML = `
        <div class="card" style="border-color: ${isCorrect ? 'var(--success-color)' : 'var(--error-color)'};">
            <div style="text-align: center;">
                <i class="fas ${isCorrect ? 'fa-check-circle' : 'fa-times-circle'}"
                   style="font-size: 3rem; color: ${isCorrect ? 'var(--success-color)' : 'var(--error-color)'}; margin-bottom: var(--spacing-md);"></i>
                <h3 style="color: ${isCorrect ? 'var(--success-color)' : 'var(--error-color)'}; margin-bottom: var(--spacing-md);">
                    ${isCorrect ? '回答正确！' : '回答错误！'}
                </h3>

                <div style="background: var(--secondary-color); padding: var(--spacing-md); border-radius: var(--radius-md); margin: var(--spacing-md) 0; text-align: left;">
                    <div style="margin-bottom: var(--spacing-sm);">
                        <span style="color: ${isCorrect ? 'var(--success-color)' : 'var(--error-color)'}; font-weight: 600;">您的答案：</span>
                        <span style="font-weight: 500;">${formatAnswerDisplay(singleQuestionAnswer, singleQuestion.type)}</span>
                    </div>
                    <div style="margin-bottom: var(--spacing-sm);">
                        <span style="color: var(--success-color); font-weight: 600;">正确答案：</span>
                        <span style="font-weight: 500; color: var(--success-color);">${formatAnswerDisplay(correctAnswer, singleQuestion.type) || '答案未设置'}</span>
                    </div>
                    ${singleQuestion.explanation ? `
                        <div style="color: var(--text-secondary); font-size: 0.9rem; line-height: 1.5; margin-top: var(--spacing-sm); padding-top: var(--spacing-sm); border-top: 1px solid var(--border-color);">
                            <strong style="color: var(--text-primary);">💡 解析：</strong>${singleQuestion.explanation}
                        </div>
                    ` : ''}
                </div>

                <!-- AI详细解析区域 -->
                <div id="aiExplanationArea" style="margin: var(--spacing-lg) 0;">
                    <button class="btn btn-success ai-btn" onclick="generateAIExplanationForBrowse('${singleQuestion.id}', '${singleQuestionAnswer}', ${isCorrect})" ${!aiService || !aiService.isAvailable ? 'disabled' : ''}>
                        <i class="fas fa-robot"></i> AI详细解析
                    </button>
                    ${!aiService || !aiService.isAvailable ? '<p style="color: var(--error-color); font-size: 0.85rem; margin-top: var(--spacing-xs); text-align: center;"><i class="fas fa-exclamation-triangle"></i> AI服务未连接</p>' : ''}
                </div>

                <div style="margin-top: var(--spacing-lg); display: flex; gap: var(--spacing-md); justify-content: center; flex-wrap: wrap;">
                    <button class="btn btn-primary" onclick="showNextQuestionInBrowse()" title="快捷键: N 或 →">
                        <i class="fas fa-forward"></i> 下一道题
                    </button>
                    <button class="btn btn-success" onclick="findSimilarQuestionInBrowse()" title="快捷键: S">
                        <i class="fas fa-search"></i> 相似题目
                    </button>
                    <button class="btn btn-secondary" onclick="updateBrowsePage()" title="快捷键: B 或 ←">
                        <i class="fas fa-list"></i> 返回题目预览
                    </button>
                </div>

                <div style="margin-top: var(--spacing-md); text-align: center; color: var(--text-muted); font-size: 0.8rem;">
                    <i class="fas fa-keyboard"></i> 快捷键：N(下一题) | S(相似题) | B(返回) | Enter(提交)
                </div>
            </div>
        </div>
    `;

    // 隐藏提交按钮
    const submitBtn = document.getElementById('submitBrowseBtn');
    if (submitBtn) {
        submitBtn.style.display = 'none';
    }

    // 更新统计数据（不刷新当前页面）
    updateDashboard();
    updateStatsPage();

    // 暂时不清除练习状态，保持在题目详情页面
    // singlePracticeMode = false;
    // isPracticeInProgress = false;
}

// 格式化答案显示
function formatAnswerDisplay(answer) {
    if (!answer && answer !== 0 && answer !== false) {
        return '<span style="color: var(--error-color);">未设置答案</span>';
    }

    if (Array.isArray(answer)) {
        return answer.join(', ');
    }

    if (typeof answer === 'boolean') {
        return answer ? '正确' : '错误';
    }

    return String(answer);
}

// 显示下一道题（题目浏览页面）
function showNextQuestionInBrowse() {
    if (!singleQuestion) {
        showNotification('无法获取当前题目信息', 'error');
        return;
    }

    // 获取当前显示的题目列表（考虑筛选条件）
    const category = document.getElementById('browseCategoryFilter')?.value || '';
    const difficulty = document.getElementById('browseDifficultyFilter')?.value || '';
    const search = document.getElementById('browseSearchInput')?.value || '';

    const filteredQuestions = filterQuestions({
        category: category,
        difficulty: difficulty,
        search: search
    });

    if (filteredQuestions.length === 0) {
        showNotification('没有可用的题目', 'warning');
        return;
    }

    // 找到当前题目在筛选列表中的位置
    const currentIndex = filteredQuestions.findIndex(q => q.id === singleQuestion.id);

    if (currentIndex === -1) {
        // 当前题目不在筛选列表中，显示第一道题
        showQuestionInBrowse(filteredQuestions[0].id);
        return;
    }

    // 优先推荐相同分类和难度的题目
    const currentCategory = singleQuestion.category;
    const currentDifficulty = singleQuestion.difficulty;

    // 获取相同分类和难度的未答题目
    const similarQuestions = filteredQuestions.filter(q =>
        q.category === currentCategory &&
        q.difficulty === currentDifficulty &&
        q.id !== singleQuestion.id &&
        !userData.answeredQuestions[q.id]
    );

    let nextQuestion;

    if (similarQuestions.length > 0) {
        // 有相似的未答题目，随机选择一道
        const randomIndex = Math.floor(Math.random() * similarQuestions.length);
        nextQuestion = similarQuestions[randomIndex];
        showNotification(`推荐相同类型题目：${currentCategory} - ${getDifficultyName(currentDifficulty)}`, 'info');
    } else {
        // 没有相似题目，按顺序选择下一道
        let nextIndex = currentIndex + 1;

        // 如果已经是最后一道题，循环到第一道题
        if (nextIndex >= filteredQuestions.length) {
            nextIndex = 0;
            showNotification('已到最后一题，从第一题开始', 'info');
        }

        nextQuestion = filteredQuestions[nextIndex];
    }

    showQuestionInBrowse(nextQuestion.id);
}

// 获取当前题目进度信息
function getCurrentQuestionProgress() {
    if (!singleQuestion) return '';

    // 获取当前筛选条件下的题目列表
    const category = document.getElementById('browseCategoryFilter')?.value || '';
    const difficulty = document.getElementById('browseDifficultyFilter')?.value || '';
    const search = document.getElementById('browseSearchInput')?.value || '';

    const filteredQuestions = filterQuestions({
        category: category,
        difficulty: difficulty,
        search: search
    });

    const currentIndex = filteredQuestions.findIndex(q => q.id === singleQuestion.id);
    const totalQuestions = filteredQuestions.length;

    if (currentIndex === -1) {
        return `共 ${totalQuestions} 道题目`;
    }

    const questionNumber = currentIndex + 1;
    const answeredCount = filteredQuestions.filter(q => userData.answeredQuestions[q.id]).length;

    return `第 ${questionNumber}/${totalQuestions} 题 | 已答 ${answeredCount} 题`;
}

// 查找相似题目（题目浏览页面）
function findSimilarQuestionInBrowse() {
    if (!singleQuestion) {
        showNotification('无法获取当前题目信息', 'error');
        return;
    }

    const currentCategory = singleQuestion.category;
    const currentDifficulty = singleQuestion.difficulty;

    // 获取相同分类和难度的题目，排除当前题目
    const similarQuestions = questions.filter(q =>
        q.category === currentCategory &&
        q.difficulty === currentDifficulty &&
        q.id !== singleQuestion.id
    );

    if (similarQuestions.length === 0) {
        showNotification(`没有找到更多"${currentCategory}"分类的"${getDifficultyName(currentDifficulty)}"题目`, 'info');
        return;
    }

    // 优先选择未答过的题目
    const unansweredSimilar = similarQuestions.filter(q => !userData.answeredQuestions[q.id]);
    const targetQuestions = unansweredSimilar.length > 0 ? unansweredSimilar : similarQuestions;

    // 随机选择一道相似题目
    const randomIndex = Math.floor(Math.random() * targetQuestions.length);
    const selectedQuestion = targetQuestions[randomIndex];

    showNotification(`找到 ${similarQuestions.length} 道相似题目，${unansweredSimilar.length > 0 ? '优先显示未答题目' : '随机选择一道'}`, 'success');
    showQuestionInBrowse(selectedQuestion.id);
}

// 为题目浏览页面生成AI解析
async function generateAIExplanationForBrowse(questionId, userAnswer, isCorrect) {
    const question = questions.find(q => q.id === questionId);
    if (!question) {
        showNotification('找不到题目信息', 'error');
        return;
    }

    if (!aiService || !aiService.isAvailable) {
        showNotification('AI服务不可用，请检查Ollama连接', 'warning');
        return;
    }

    // 显示加载状态
    const aiButton = event.target;
    const originalText = aiButton.innerHTML;
    aiButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> AI分析中...';
    aiButton.disabled = true;

    try {
        const explanation = await aiService.generateDetailedExplanation(question, userAnswer, isCorrect);

        // 显示AI解析结果
        showAIExplanationModal(question, userAnswer, isCorrect, explanation);

    } catch (error) {
        console.error('AI解析失败:', error);
        showNotification('AI解析失败: ' + error.message, 'error');
    } finally {
        // 恢复按钮状态
        aiButton.innerHTML = originalText;
        aiButton.disabled = false;
    }
}

// 添加键盘快捷键支持
document.addEventListener('keydown', function(event) {
    // 防止在输入框中触发
    if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
        return;
    }

    // 检查是否在题目练习页面
    const browseQuestionContainer = document.getElementById('browseQuestionContainer');
    const browseQuestionResult = document.getElementById('browseQuestionResult');

    if (!browseQuestionContainer) {
        return;
    }

    switch(event.key) {
        case 'Enter':
            // 回车键提交答案
            event.preventDefault();
            const submitBtn = document.getElementById('submitBrowseBtn');
            if (submitBtn && submitBtn.style.display !== 'none') {
                submitBrowseAnswer();
            }
            break;
        case 'ArrowRight':
        case 'n':
        case 'N':
            // 右箭头或N键：下一道题
            event.preventDefault();
            if (browseQuestionResult && browseQuestionResult.style.display !== 'none') {
                showNextQuestionInBrowse();
            }
            break;
        case 'ArrowLeft':
        case 'b':
        case 'B':
            // 左箭头或B键：返回题目列表
            event.preventDefault();
            if (browseQuestionResult && browseQuestionResult.style.display !== 'none') {
                updateBrowsePage();
            }
            break;
        case 's':
        case 'S':
            // S键：相似题目
            event.preventDefault();
            if (browseQuestionResult && browseQuestionResult.style.display !== 'none') {
                findSimilarQuestionInBrowse();
            }
            break;
    }
});

// 显示AI内容统计
function showAIContentStats() {
    if (!aiService || !aiService.isAvailable) {
        showNotification('AI服务不可用', 'warning');
        return;
    }

    const aiClassifiedCount = questions.filter(q => q.aiClassified).length;
    const aiAssessedCount = questions.filter(q => q.aiAssessed).length;
    const totalQuestions = questions.length;

    const modal = createAIModal('AI内容分析报告', `
        <div class="ai-content-stats">
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: var(--spacing-lg); margin-bottom: var(--spacing-xl);">
                <div class="ai-stats-card">
                    <div class="ai-stats-icon">
                        <i class="fas fa-tags"></i>
                    </div>
                    <div class="ai-stats-number">${aiClassifiedCount}</div>
                    <div class="ai-stats-label">AI自动分类</div>
                </div>
                <div class="ai-stats-card">
                    <div class="ai-stats-icon">
                        <i class="fas fa-chart-bar"></i>
                    </div>
                    <div class="ai-stats-number">${aiAssessedCount}</div>
                    <div class="ai-stats-label">AI难度评估</div>
                </div>
                <div class="ai-stats-card">
                    <div class="ai-stats-icon">
                        <i class="fas fa-percentage"></i>
                    </div>
                    <div class="ai-stats-number">${Math.round((aiClassifiedCount / totalQuestions) * 100)}%</div>
                    <div class="ai-stats-label">AI处理覆盖率</div>
                </div>
            </div>

            <div style="background: var(--secondary-color); padding: var(--spacing-lg); border-radius: var(--radius-md); margin-bottom: var(--spacing-lg);">
                <h4 style="color: var(--primary-color); margin-bottom: var(--spacing-md);">
                    <i class="fas fa-lightbulb"></i> AI优化建议
                </h4>
                <ul style="color: var(--text-secondary); line-height: 1.6;">
                    ${aiClassifiedCount < totalQuestions ? `<li>还有 ${totalQuestions - aiClassifiedCount} 道题目可以进行AI自动分类</li>` : ''}
                    ${aiAssessedCount < totalQuestions ? `<li>还有 ${totalQuestions - aiAssessedCount} 道题目可以进行AI难度评估</li>` : ''}
                    ${aiClassifiedCount === totalQuestions && aiAssessedCount === totalQuestions ? '<li style="color: var(--success-color);">所有题目已完成AI优化处理</li>' : ''}
                </ul>
            </div>

            <div style="text-align: center;">
                <button class="btn btn-primary ai-btn" onclick="aiContentManager.batchProcessExistingQuestions(); closeAIModal();">
                    <i class="fas fa-magic"></i> 开始AI批量优化
                </button>
            </div>
        </div>
    `);
}

// 全局练习题目函数（供HTML调用）
function practiceQuestion(questionId) {
    const question = questions.find(q => q.id === questionId);
    if (!question) {
        showNotification('题目不存在', 'error');
        return;
    }

    // 设置单题考试模式
    singleQuestion = question;
    singleQuestionAnswer = null;
    singlePracticeMode = true;
    isPracticeInProgress = true;

    // 切换到练习页面
    showTab('practice');

    // 延迟显示单题练习，确保页面切换完成
    setTimeout(() => {
        if (typeof showSingleQuestionPractice === 'function') {
            showSingleQuestionPractice();
        } else {
            // 如果函数不存在，直接更新练习页面内容
            updatePracticePageForSingleQuestion();
        }
    }, 200);
}

// 更新练习页面为单题模式
function updatePracticePageForSingleQuestion() {
    const practiceContent = document.getElementById('practiceContent');
    if (!practiceContent || !singleQuestion) return;

    practiceContent.innerHTML = `
        <div class="card">
            <div style="text-align: center; margin-bottom: var(--spacing-lg);">
                <h3 style="color: var(--primary-color);">单题考试模式</h3>
            </div>

            <div id="singleQuestionContainer">
                ${renderSingleQuestionContent()}
            </div>

            <div style="text-align: center; margin-top: var(--spacing-lg);">
                <button class="btn btn-primary btn-large" onclick="submitSingleAnswer()" id="submitSingleBtn">
                    <i class="fas fa-check"></i> 提交答案
                </button>
                <button class="btn btn-secondary" onclick="updatePracticePage()" style="margin-left: var(--spacing-md);">
                    <i class="fas fa-arrow-left"></i> 返回
                </button>
            </div>
        </div>

        <div id="singleQuestionResult" style="display: none; margin-top: var(--spacing-lg);">
            <!-- 结果将通过JavaScript生成 -->
        </div>
    `;
}

// 渲染单题内容
function renderSingleQuestionContent() {
    if (!singleQuestion) return '';

    const question = singleQuestion;

    // 填空题特殊处理
    if (question.type === 'fill') {
        return renderFillQuestion(question, singleQuestionAnswer, true, false);
    }

    let optionsHtml = '';

    if (question.type === 'single') {
        optionsHtml = question.options.map((option, index) => {
            const isSelected = singleQuestionAnswer === option;
            return `
                <div class="option ${isSelected ? 'selected' : ''}" onclick="selectSingleOption('${question.id}', '${option}', 'single')">
                    <input type="radio" name="q${question.id}" value="${option}" ${isSelected ? 'checked' : ''}>
                    <label style="cursor: pointer; margin-left: var(--spacing-sm);">${option}</label>
                </div>
            `;
        }).join('');
    } else if (question.type === 'multiple') {
        optionsHtml = question.options.map((option, index) => {
            const isSelected = Array.isArray(singleQuestionAnswer) && singleQuestionAnswer.includes(option);
            return `
                <div class="option ${isSelected ? 'selected' : ''}" onclick="selectSingleMultipleOption('${question.id}', '${option}')">
                    <input type="checkbox" name="q${question.id}" value="${option}" ${isSelected ? 'checked' : ''}>
                    <label style="cursor: pointer; margin-left: var(--spacing-sm);">${option}</label>
                </div>
            `;
        }).join('');
    } else if (question.type === 'judge') {
        const trueSelected = singleQuestionAnswer === '正确';
        const falseSelected = singleQuestionAnswer === '错误';

        optionsHtml = `
            <div class="option ${trueSelected ? 'selected' : ''}" onclick="selectSingleOption('${question.id}', '正确', 'judge')">
                <input type="radio" name="q${question.id}" value="正确" ${trueSelected ? 'checked' : ''}>
                <label style="cursor: pointer; margin-left: var(--spacing-sm);">正确</label>
            </div>
            <div class="option ${falseSelected ? 'selected' : ''}" onclick="selectSingleOption('${question.id}', '错误', 'judge')">
                <input type="radio" name="q${question.id}" value="错误" ${falseSelected ? 'checked' : ''}>
                <label style="cursor: pointer; margin-left: var(--spacing-sm);">错误</label>
            </div>
        `;
    }

    return `
        <div class="question-header">
            <div class="question-meta">
                <span class="tag ${getQuestionTypeClass(question.type)}">${getQuestionTypeName(question.type)}</span>
                <span class="tag ${getDifficultyClass(question.difficulty)}">${getDifficultyName(question.difficulty)}</span>
                <span class="tag">${question.category || '未分类'}</span>
                ${question.tags ? question.tags.map(tag => `<span class="tag">${tag}</span>`).join('') : ''}
            </div>
        </div>
        <h3 class="question-title">${question.title}</h3>
        <p class="question-content">${question.content}</p>
        <div class="options">
            ${optionsHtml}
        </div>
    `;
}

// 单题练习选项选择函数
function selectSingleOption(questionId, option, type) {
    singleQuestionAnswer = option;
    updatePracticePageForSingleQuestion();
}

function selectSingleMultipleOption(questionId, option) {
    if (!Array.isArray(singleQuestionAnswer)) {
        singleQuestionAnswer = [];
    }

    const index = singleQuestionAnswer.indexOf(option);
    if (index > -1) {
        singleQuestionAnswer.splice(index, 1);
    } else {
        singleQuestionAnswer.push(option);
    }
    updatePracticePageForSingleQuestion();
}

// 获取正确答案的显示文本
function getCorrectAnswerDisplay(question) {
    if (!question) return 'undefined';

    // 优先使用 answer 字段，如果没有则使用 correctAnswer 字段
    const correctAnswer = question.answer || question.correctAnswer;

    if (!correctAnswer) return 'undefined';

    if (Array.isArray(correctAnswer)) {
        return correctAnswer.join(', ');
    }

    return correctAnswer.toString();
}

// 提交单题答案
function submitSingleAnswer() {
    if (!singleQuestionAnswer ||
        (Array.isArray(singleQuestionAnswer) && singleQuestionAnswer.length === 0)) {
        showNotification('请选择答案', 'warning');
        return;
    }

    showSingleQuestionResult();
}

// 显示单题结果
function showSingleQuestionResult() {
    const resultContainer = document.getElementById('singleQuestionResult');
    if (!resultContainer) {
        console.error('结果容器未找到');
        return;
    }
    if (!singleQuestion) {
        console.error('单题数据未找到');
        return;
    }



    // 判断答案是否正确
    let isCorrect = false;
    const correctAnswer = singleQuestion.answer || singleQuestion.correctAnswer;

    if (singleQuestion.type === 'judge') {
        isCorrect = compareJudgeAnswers(singleQuestionAnswer, correctAnswer);
    } else if (singleQuestion.type === 'single') {
        const correctLetter = extractOptionLetter(correctAnswer);
        const userLetter = extractOptionLetter(singleQuestionAnswer);
        isCorrect = correctLetter === userLetter;
    } else if (singleQuestion.type === 'multiple') {
        const correctAnswers = Array.isArray(correctAnswer) ? correctAnswer : [correctAnswer];
        const userAnswers = Array.isArray(singleQuestionAnswer) ? singleQuestionAnswer : [singleQuestionAnswer];

        const correctLetters = correctAnswers.map(ans => extractOptionLetter(ans)).sort();
        const userLetters = userAnswers.map(ans => extractOptionLetter(ans)).sort();

        isCorrect = correctLetters.length === userLetters.length &&
                   correctLetters.every((letter, index) => letter === userLetters[index]);
    } else if (singleQuestion.type === 'fill') {
        const userAnswers = Array.isArray(singleQuestionAnswer) ? singleQuestionAnswer : [singleQuestionAnswer];
        const correctAnswers = Array.isArray(correctAnswer) ? correctAnswer : [correctAnswer];
        isCorrect = compareFillAnswers(userAnswers, correctAnswers);
    }

    // 记录答题结果
    recordAnswer(singleQuestion.id, singleQuestionAnswer, isCorrect, 0);

    // 显示结果
    resultContainer.style.display = 'block';
    resultContainer.innerHTML = `
        <div class="card" style="border-color: ${isCorrect ? 'var(--success-color)' : 'var(--error-color)'};">
            <div style="text-align: center;">
                <i class="fas ${isCorrect ? 'fa-check-circle' : 'fa-times-circle'}"
                   style="font-size: 3rem; color: ${isCorrect ? 'var(--success-color)' : 'var(--error-color)'}; margin-bottom: var(--spacing-md);"></i>
                <h3 style="color: ${isCorrect ? 'var(--success-color)' : 'var(--error-color)'}; margin-bottom: var(--spacing-md);">
                    ${isCorrect ? '回答正确！' : '回答错误！'}
                </h3>

                <div style="background: var(--secondary-color); padding: var(--spacing-md); border-radius: var(--radius-md); margin: var(--spacing-md) 0; text-align: left;">
                    <div style="margin-bottom: var(--spacing-sm);">
                        <span style="color: ${isCorrect ? 'var(--success-color)' : 'var(--error-color)'}; font-weight: 600;">您的答案：</span>
                        <span>${formatAnswerDisplay(singleQuestionAnswer, singleQuestion.type)}</span>
                    </div>
                    <div style="margin-bottom: var(--spacing-sm);">
                        <span style="color: var(--success-color); font-weight: 600;">正确答案：</span>
                        <span>${formatAnswerDisplay(getCorrectAnswerDisplay(singleQuestion), singleQuestion.type)}</span>
                    </div>
                    ${singleQuestion.explanation ? `
                        <div style="color: var(--text-secondary); font-size: 0.9rem; line-height: 1.5;">
                            <strong>解析：</strong>${singleQuestion.explanation}
                        </div>
                    ` : ''}
                </div>

                <div style="margin-top: var(--spacing-lg);">
                    <button class="btn btn-primary" onclick="practiceNextSimilarQuestion()">
                        <i class="fas fa-forward"></i> 下一道题
                    </button>
                    <button class="btn btn-secondary" onclick="showTab('browse')" style="margin-left: var(--spacing-md);">
                        <i class="fas fa-list"></i> 返回题目预览
                    </button>
                </div>
            </div>
        </div>
    `;

    // 隐藏提交按钮
    const submitBtn = document.getElementById('submitSingleBtn');
    if (submitBtn) {
        submitBtn.style.display = 'none';
    }

    // 更新所有页面数据
    refreshAllPages();

    // 单题练习完成，清除练习状态
    if (singlePracticeMode) {
        isPracticeInProgress = false;
    }
}

// 练习下一道相似题目
function practiceNextSimilarQuestion() {
    if (!singleQuestion) {
        showNotification('无法获取当前题目信息', 'error');
        return;
    }

    // 获取相同难度的题目
    const similarQuestions = questions.filter(q =>
        q.id !== singleQuestion.id &&
        q.difficulty === singleQuestion.difficulty
    );

    if (similarQuestions.length === 0) {
        // 如果没有相同难度的题目，获取所有其他题目
        const otherQuestions = questions.filter(q => q.id !== singleQuestion.id);
        if (otherQuestions.length === 0) {
            showNotification('没有更多题目了', 'info');
            return;
        }
        // 随机选择一道题目
        const randomIndex = Math.floor(Math.random() * otherQuestions.length);
        const nextQuestion = otherQuestions[randomIndex];
        practiceQuestion(nextQuestion.id);
    } else {
        // 随机选择一道相同难度的题目
        const randomIndex = Math.floor(Math.random() * similarQuestions.length);
        const nextQuestion = similarQuestions[randomIndex];
        practiceQuestion(nextQuestion.id);
    }
}

// 设置交互效果
function setupInteractiveEffects() {
    // 添加按钮波纹效果
    document.addEventListener('click', function(e) {
        const target = e.target;
        if (target && typeof target.closest === 'function') {
            const button = target.closest('.btn');
            if (button) {
                const ripple = document.createElement('span');
                const rect = button.getBoundingClientRect();
                const size = Math.max(rect.width, rect.height);
                const x = e.clientX - rect.left - size / 2;
                const y = e.clientY - rect.top - size / 2;

                ripple.style.cssText = `
                    position: absolute;
                    width: ${size}px;
                    height: ${size}px;
                    left: ${x}px;
                    top: ${y}px;
                    background: rgba(255, 255, 255, 0.3);
                    border-radius: 50%;
                    transform: scale(0);
                    animation: ripple 0.6s linear;
                    pointer-events: none;
                `;

                button.style.position = 'relative';
                button.style.overflow = 'hidden';
                button.appendChild(ripple);

                setTimeout(() => {
                    if (ripple.parentNode) {
                        ripple.parentNode.removeChild(ripple);
                    }
                }, 600);
            }
        }
    });

    // 添加卡片悬停效果
    document.addEventListener('mouseenter', function(e) {
        const target = e.target;
        if (target && typeof target.closest === 'function') {
            const card = target.closest('.card, .stat-card, .question-card');
            if (card) {
                card.style.transform = 'translateY(-4px)';
            }
        }
    }, true);

    document.addEventListener('mouseleave', function(e) {
        const target = e.target;
        if (target && typeof target.closest === 'function') {
            const card = target.closest('.card, .stat-card, .question-card');
            if (card) {
                card.style.transform = 'translateY(0)';
            }
        }
    }, true);
}

// 更新练习页面
function updatePracticePage() {
    const practiceContent = document.getElementById('practiceContent');
    if (!practiceContent) return;

    practiceContent.innerHTML = `
        <div class="card">
            <h3 style="margin-bottom: var(--spacing-lg); color: var(--text-primary);">考试设置</h3>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: var(--spacing-md); margin-bottom: var(--spacing-xl);">
                <div>
                    <label style="display: block; margin-bottom: var(--spacing-xs); color: var(--text-secondary); font-weight: 500;">题目分类</label>
                    <select id="categoryFilter" class="filter-select" style="width: 100%;">
                        <option value="">全部分类</option>
                        ${getCategories().map(cat => `<option value="${cat}">${cat}</option>`).join('')}
                    </select>
                </div>
                <div>
                    <label style="display: block; margin-bottom: var(--spacing-xs); color: var(--text-secondary); font-weight: 500;">难度等级</label>
                    <select id="difficultyFilter" class="filter-select" style="width: 100%;">
                        <option value="">全部难度</option>
                        <option value="easy">简单</option>
                        <option value="medium">中等</option>
                        <option value="hard">困难</option>
                    </select>
                </div>
                <div>
                    <label style="display: block; margin-bottom: var(--spacing-xs); color: var(--text-secondary); font-weight: 500;">题目数量</label>
                    <select id="practiceQuestionCount" class="filter-select" style="width: 100%;" onchange="handleQuestionCountChange()">
                        <option value="10">10题</option>
                        <option value="20">20题</option>
                        <option value="50">50题</option>
                        <option value="all">全部</option>
                        <option value="custom">自定义</option>
                    </select>
                    <input type="number" id="customQuestionCount" class="filter-select" style="width: 100%; margin-top: var(--spacing-xs); display: none;" placeholder="请输入题目数量" min="1" max="1000">
                </div>
            </div>
            <div style="text-align: center;">
                <button class="btn btn-primary btn-large" onclick="startPractice()">
                    <i class="fas fa-play"></i> 开始考试
                </button>
            </div>
        </div>

        <div id="practiceArea" style="display: none;">
            <!-- 考试区域将通过JavaScript动态生成 -->
        </div>
    `;
}

// 处理题目数量选择变化
function handleQuestionCountChange() {
    const select = document.getElementById('practiceQuestionCount');
    const customInput = document.getElementById('customQuestionCount');

    if (select && customInput) {
        if (select.value === 'custom') {
            customInput.style.display = 'block';
            customInput.focus();
        } else {
            customInput.style.display = 'none';
            customInput.value = '';
        }
    }
}

// 设置页面离开确认
function setupPageLeaveConfirmation() {
    // 监听页面刷新/关闭（保留原生确认，因为自定义弹窗无法在beforeunload中使用）
    window.addEventListener('beforeunload', function(e) {
        if (isPracticeInProgress) {
            const message = '您正在进行考试，离开页面将丢失当前进度。确定要离开吗？';
            e.preventDefault();
            e.returnValue = message;
            return message;
        }
    });

    // 监听标签页切换
    document.addEventListener('visibilitychange', function() {
        if (document.hidden && isPracticeInProgress) {
            // 页面被隐藏时的处理（可选）
            console.log('用户切换了标签页，考试仍在进行中');
        }
    });
}

// 显示标签页切换确认
async function showTabSwitchConfirmation(targetTab) {
    if (isPracticeInProgress && currentTab === 'practice') {
        const confirmed = await customModal.confirm({
            title: '离开考试确认',
            message: '您正在进行考试，切换页面将丢失当前进度。确定要离开吗？',
            type: 'warning',
            confirmText: '确定离开',
            cancelText: '继续考试'
        });

        if (!confirmed) {
            return false;
        }
        // 用户确认离开，清除考试状态
        isPracticeInProgress = false;
        if (typeof stopPracticeTimer === 'function') {
            stopPracticeTimer();
        }
    }
    return true;
}

// 自定义弹窗组件
class CustomModal {
    constructor() {
        this.overlay = null;
        this.isOpen = false;
    }

    // 创建弹窗HTML
    createModal(options = {}) {
        const {
            title = '确认',
            message = '',
            type = 'warning', // warning, info, success, error
            confirmText = '确定',
            cancelText = '取消',
            showCancel = true
        } = options;

        const iconClass = type === 'warning' ? 'fas fa-exclamation-triangle' :
                         type === 'info' ? 'fas fa-info-circle' :
                         type === 'success' ? 'fas fa-check-circle' :
                         type === 'error' ? 'fas fa-times-circle' : 'fas fa-question-circle';

        return `
            <div class="modal-overlay" id="customModal">
                <div class="modal-content">
                    <div class="modal-header">
                        <div class="modal-icon ${type}">
                            <i class="${iconClass}"></i>
                        </div>
                        <h3 class="modal-title">${title}</h3>
                    </div>
                    <div class="modal-body">
                        <p class="modal-message">${message}</p>
                    </div>
                    <div class="modal-actions">
                        <button class="btn btn-primary" id="modalConfirm">${confirmText}</button>
                        ${showCancel ? `<button class="btn btn-secondary" id="modalCancel">${cancelText}</button>` : ''}
                    </div>
                </div>
            </div>
        `;
    }

    // 显示确认弹窗
    confirm(options = {}) {
        return new Promise((resolve) => {
            if (this.isOpen) {
                resolve(false);
                return;
            }

            // 创建弹窗
            const modalHTML = this.createModal(options);
            document.body.insertAdjacentHTML('beforeend', modalHTML);

            this.overlay = document.getElementById('customModal');
            this.isOpen = true;

            // 显示弹窗
            setTimeout(() => {
                this.overlay.classList.add('show');
            }, 10);

            // 绑定事件
            const confirmBtn = document.getElementById('modalConfirm');
            const cancelBtn = document.getElementById('modalCancel');

            const handleConfirm = () => {
                this.close();
                resolve(true);
            };

            const handleCancel = () => {
                this.close();
                resolve(false);
            };

            const handleOverlayClick = (e) => {
                if (e.target === this.overlay) {
                    this.close();
                    resolve(false);
                }
            };

            const handleEscape = (e) => {
                if (e.key === 'Escape') {
                    this.close();
                    resolve(false);
                }
            };

            confirmBtn.addEventListener('click', handleConfirm);
            if (cancelBtn) {
                cancelBtn.addEventListener('click', handleCancel);
            }
            this.overlay.addEventListener('click', handleOverlayClick);
            document.addEventListener('keydown', handleEscape);

            // 保存清理函数
            this.cleanup = () => {
                confirmBtn.removeEventListener('click', handleConfirm);
                if (cancelBtn) {
                    cancelBtn.removeEventListener('click', handleCancel);
                }
                this.overlay.removeEventListener('click', handleOverlayClick);
                document.removeEventListener('keydown', handleEscape);
            };
        });
    }

    // 显示提示弹窗
    alert(options = {}) {
        const alertOptions = {
            ...options,
            showCancel: false,
            confirmText: options.confirmText || '确定'
        };
        return this.confirm(alertOptions);
    }

    // 关闭弹窗
    close() {
        if (!this.isOpen || !this.overlay) return;

        this.overlay.classList.remove('show');

        setTimeout(() => {
            if (this.cleanup) {
                this.cleanup();
            }
            if (this.overlay && this.overlay.parentNode) {
                this.overlay.parentNode.removeChild(this.overlay);
            }
            this.overlay = null;
            this.isOpen = false;
        }, 300);
    }
}

// 创建全局弹窗实例
const customModal = new CustomModal();

// 便捷函数
window.showConfirm = (message, title = '确认') => {
    return customModal.confirm({
        title: title,
        message: message,
        type: 'warning'
    });
};

window.showAlert = (message, title = '提示', type = 'info') => {
    return customModal.alert({
        title: title,
        message: message,
        type: type
    });
};

// 分页状态
let currentStatsPage = 1;
const statsPageSize = 10;

// 更新统计页面
function updateStatsPage() {
    const statsContent = document.getElementById('statsContent');
    if (!statsContent) return;

    const stats = getStatistics();
    const categoryStats = getCategoryStatistics();

    statsContent.innerHTML = `
        <div class="stats-grid-single-row">
            <div class="stat-card">
                <i class="fas fa-tasks stat-icon"></i>
                <div class="stat-number">${stats.answeredQuestions}</div>
                <div class="stat-label">累计答题</div>
            </div>
            <div class="stat-card">
                <i class="fas fa-check stat-icon"></i>
                <div class="stat-number">${stats.correctAnswers}</div>
                <div class="stat-label">正确题数</div>
            </div>
            <div class="stat-card">
                <i class="fas fa-chart-line stat-icon"></i>
                <div class="stat-number">${stats.correctRate}%</div>
                <div class="stat-label">正确率</div>
            </div>
            <div class="stat-card">
                <i class="fas fa-clock stat-icon"></i>
                <div class="stat-number">${stats.studyDays}</div>
                <div class="stat-label">学习天数</div>
            </div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); gap: var(--spacing-xl); margin-bottom: var(--spacing-xl);">
            <div class="card">
                <h3 style="margin-bottom: var(--spacing-lg); color: var(--text-primary); text-align: center;">分类正确率</h3>
                <div class="chart-container">
                    <canvas id="categoryChart"></canvas>
                </div>
            </div>
            <div class="card">
                <h3 style="margin-bottom: var(--spacing-lg); color: var(--text-primary); text-align: center;">题目分布</h3>
                <div class="chart-container">
                    <canvas id="distributionChart"></canvas>
                </div>
            </div>
        </div>

        <!-- AI学习路径建议卡片 -->
        <div class="ai-stats-card" style="margin-bottom: var(--spacing-xl);">
            <div class="ai-stats-icon">
                <i class="fas fa-robot"></i>
            </div>
            <h3 style="color: var(--primary-color); margin-bottom: var(--spacing-md);">AI学习助手</h3>
            <p style="color: var(--text-secondary); margin-bottom: var(--spacing-lg);">基于您的学习数据，AI为您提供个性化的学习建议</p>
            <div style="display: flex; gap: var(--spacing-md); justify-content: center; flex-wrap: wrap;">
                <button class="btn btn-primary ai-btn" onclick="generateLearningPath()" ${!aiService || !aiService.isAvailable ? 'disabled' : ''}>
                    <i class="fas fa-route"></i> 生成学习路径
                </button>
                <button class="btn btn-secondary ai-btn" onclick="aiContentManager.batchProcessExistingQuestions()" ${!aiService || !aiService.isAvailable ? 'disabled' : ''}>
                    <i class="fas fa-magic"></i> AI优化题库
                </button>
            </div>
            ${!aiService || !aiService.isAvailable ? '<p style="color: var(--error-color); font-size: 0.85rem; margin-top: var(--spacing-sm);"><i class="fas fa-exclamation-triangle"></i> AI服务未连接</p>' : ''}
        </div>

        <div class="card">
            <h3 style="margin-bottom: var(--spacing-lg); color: var(--text-primary);">分类详细统计</h3>
            <div id="categoryStatsContainer">
                ${renderCategoryStatsPage(categoryStats, currentStatsPage)}
            </div>
        </div>
    `;

    // 初始化图表
    setTimeout(() => {
        initializeCharts(categoryStats);
    }, 100);
}

// 更新数据管理页面
function updateManagePage() {
    const manageContent = document.getElementById('manageContent');
    if (!manageContent) return;

    const storageInfo = getStorageInfo();

    manageContent.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: var(--spacing-lg); margin-bottom: var(--spacing-xl);">
            <div class="card" style="text-align: center;">
                <i class="fas fa-download" style="font-size: 2.5rem; color: var(--primary-color); margin-bottom: var(--spacing-md);"></i>
                <h4 style="margin-bottom: var(--spacing-sm);">完整数据备份</h4>
                <p style="color: var(--text-secondary); margin-bottom: var(--spacing-md);">导出所有学习数据和题库到本地文件</p>
                <button class="btn btn-primary" onclick="exportData()">
                    <i class="fas fa-download"></i> 导出全部数据
                </button>
            </div>

            <div class="card" style="text-align: center;">
                <i class="fas fa-file-export" style="font-size: 2.5rem; color: var(--success-color); margin-bottom: var(--spacing-md);"></i>
                <h4 style="margin-bottom: var(--spacing-sm);">面试题导出</h4>
                <p style="color: var(--text-secondary); margin-bottom: var(--spacing-md);">仅导出面试题库，不包含学习记录</p>
                <button class="btn btn-success" onclick="exportQuestions()">
                    <i class="fas fa-file-export"></i> 导出面试题
                </button>
            </div>

            <div class="card" style="text-align: center;">
                <i class="fas fa-upload" style="font-size: 2.5rem; color: var(--primary-color); margin-bottom: var(--spacing-md);"></i>
                <h4 style="margin-bottom: var(--spacing-sm);">数据恢复</h4>
                <p style="color: var(--text-secondary); margin-bottom: var(--spacing-md);">从备份文件恢复您的学习数据</p>
                <input type="file" id="restoreInput" accept=".json" style="margin-bottom: var(--spacing-sm);">
                <button class="btn btn-secondary" onclick="importData()">
                    <i class="fas fa-upload"></i> 恢复数据
                </button>
            </div>

            <div class="card" style="text-align: center;">
                <i class="fas fa-file-import" style="font-size: 2.5rem; color: var(--warning-color); margin-bottom: var(--spacing-md);"></i>
                <h4 style="margin-bottom: var(--spacing-sm);">面试题导入</h4>
                <p style="color: var(--text-secondary); margin-bottom: var(--spacing-md);">导入面试题库文件，合并到现有题库</p>
                <input type="file" id="questionsImportInput" accept=".json" style="margin-bottom: var(--spacing-sm);">
                <button class="btn btn-warning" onclick="importQuestions()">
                    <i class="fas fa-file-import"></i> 导入面试题
                </button>
            </div>

            <div class="card" style="text-align: center;">
                <i class="fas fa-trash-alt" style="font-size: 2.5rem; color: var(--error-color); margin-bottom: var(--spacing-md);"></i>
                <h4 style="margin-bottom: var(--spacing-sm);">清空数据</h4>
                <p style="color: var(--text-secondary); margin-bottom: var(--spacing-md);">清空所有题库和学习记录</p>
                <button class="btn btn-secondary" style="color: var(--error-color); border-color: var(--error-color);" onclick="clearAllData()">
                    <i class="fas fa-trash-alt"></i> 清空数据
                </button>
            </div>

            <div class="card" style="text-align: center;">
                <i class="fas fa-plus-circle" style="font-size: 2.5rem; color: var(--success-color); margin-bottom: var(--spacing-md);"></i>
                <h4 style="margin-bottom: var(--spacing-sm);">恢复默认题目</h4>
                <p style="color: var(--text-secondary); margin-bottom: var(--spacing-md);">添加系统默认的测试题目</p>
                <button class="btn btn-success" onclick="restoreDefaultQuestions()">
                    <i class="fas fa-plus-circle"></i> 恢复默认题目
                </button>
            </div>
        </div>

        <!-- AI内容管理功能 -->
        <div class="ai-stats-card" style="margin-bottom: var(--spacing-xl);">
            <div class="ai-stats-icon">
                <i class="fas fa-magic"></i>
            </div>
            <h3 style="color: var(--primary-color); margin-bottom: var(--spacing-md);">AI内容管理</h3>
            <p style="color: var(--text-secondary); margin-bottom: var(--spacing-lg);">使用AI技术优化您的题库内容，提供智能分类、去重检测和难度评估</p>
            <div style="display: flex; gap: var(--spacing-md); justify-content: center; flex-wrap: wrap;">
                <button class="btn btn-primary ai-btn" onclick="aiContentManager.batchProcessExistingQuestions()" ${!aiService || !aiService.isAvailable ? 'disabled' : ''}>
                    <i class="fas fa-robot"></i> AI批量优化
                </button>
                <button class="btn btn-secondary ai-btn" onclick="showAIContentStats()" ${!aiService || !aiService.isAvailable ? 'disabled' : ''}>
                    <i class="fas fa-chart-pie"></i> AI分析报告
                </button>
            </div>
            ${!aiService || !aiService.isAvailable ? '<p style="color: var(--error-color); font-size: 0.85rem; margin-top: var(--spacing-sm);"><i class="fas fa-exclamation-triangle"></i> 需要启动Ollama服务</p>' : ''}
        </div>

        <div class="card">
            <h3 style="margin-bottom: var(--spacing-lg); color: var(--text-primary);">存储信息</h3>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: var(--spacing-lg);">
                <div style="text-align: center;">
                    <div style="font-size: 1.5rem; font-weight: 600; color: var(--primary-color); margin-bottom: var(--spacing-xs);">${storageInfo.questionsCount}</div>
                    <div style="color: var(--text-secondary); font-size: 0.9rem;">题库总数</div>
                </div>
                <div style="text-align: center;">
                    <div style="font-size: 1.5rem; font-weight: 600; color: var(--success-color); margin-bottom: var(--spacing-xs);">${getCategories().length}</div>
                    <div style="color: var(--text-secondary); font-size: 0.9rem;">分类数量</div>
                </div>
                <div style="text-align: center;">
                    <div style="font-size: 1.5rem; font-weight: 600; color: var(--primary-color); margin-bottom: var(--spacing-xs);">${storageInfo.answeredCount}</div>
                    <div style="color: var(--text-secondary); font-size: 0.9rem;">已答题数</div>
                </div>
                <div style="text-align: center;">
                    <div style="font-size: 1.5rem; font-weight: 600; color: var(--error-color); margin-bottom: var(--spacing-xs);">${storageInfo.wrongCount}</div>
                    <div style="color: var(--text-secondary); font-size: 0.9rem;">错题数量</div>
                </div>
                <div style="text-align: center;">
                    <div style="font-size: 1.5rem; font-weight: 600; color: var(--text-muted); margin-bottom: var(--spacing-xs);">${storageInfo.totalSize}</div>
                    <div style="color: var(--text-secondary); font-size: 0.9rem;">存储大小</div>
                </div>
            </div>
        </div>

        <div class="card">
            <h3 style="margin-bottom: var(--spacing-lg); color: var(--text-primary);">功能说明</h3>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: var(--spacing-lg);">
                <div style="padding: var(--spacing-md); background: var(--secondary-color); border-radius: var(--radius-md); border-left: 4px solid var(--primary-color);">
                    <h4 style="margin-bottom: var(--spacing-sm); color: var(--primary-color);">
                        <i class="fas fa-database"></i> 完整数据备份
                    </h4>
                    <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: var(--spacing-sm);">
                        包含所有面试题、学习记录、答题历史、错题记录等完整数据，适合数据迁移和完整备份。
                    </p>
                    <div style="color: var(--text-muted); font-size: 0.8rem;">
                        <i class="fas fa-info-circle"></i> 文件名格式：testmaster-backup-YYYY-MM-DD.json
                    </div>
                </div>

                <div style="padding: var(--spacing-md); background: var(--secondary-color); border-radius: var(--radius-md); border-left: 4px solid var(--success-color);">
                    <h4 style="margin-bottom: var(--spacing-sm); color: var(--success-color);">
                        <i class="fas fa-file-export"></i> 面试题导出
                    </h4>
                    <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: var(--spacing-sm);">
                        仅包含面试题库数据，不含个人学习记录，适合分享题库或导入到其他设备。
                    </p>
                    <div style="color: var(--text-muted); font-size: 0.8rem;">
                        <i class="fas fa-info-circle"></i> 文件名格式：interview-questions-YYYY-MM-DD.json
                    </div>
                </div>

                <div style="padding: var(--spacing-md); background: var(--secondary-color); border-radius: var(--radius-md); border-left: 4px solid var(--warning-color);">
                    <h4 style="margin-bottom: var(--spacing-sm); color: var(--warning-color);">
                        <i class="fas fa-file-import"></i> 面试题导入
                    </h4>
                    <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: var(--spacing-sm);">
                        导入面试题库文件，自动合并到现有题库中，支持去重和数据验证，不影响学习记录。
                    </p>
                    <div style="color: var(--text-muted); font-size: 0.8rem;">
                        <i class="fas fa-info-circle"></i> 支持格式：面试题导出的JSON文件
                    </div>
                </div>

                <div style="padding: var(--spacing-md); background: var(--secondary-color); border-radius: var(--radius-md); border-left: 4px solid var(--primary-color);">
                    <h4 style="margin-bottom: var(--spacing-sm); color: var(--primary-color);">
                        <i class="fas fa-upload"></i> 数据恢复
                    </h4>
                    <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: var(--spacing-sm);">
                        从完整备份文件恢复所有数据，包括题库和学习记录，会覆盖现有数据。
                    </p>
                    <div style="color: var(--text-muted); font-size: 0.8rem;">
                        <i class="fas fa-info-circle"></i> 支持格式：完整数据备份的JSON文件
                    </div>
                </div>
            </div>
        </div>
    `;
}

// 图表实例存储
let categoryChart = null;
let distributionChart = null;

// 初始化图表
function initializeCharts(categoryStats) {
    // 销毁现有图表
    if (categoryChart) {
        categoryChart.destroy();
        categoryChart = null;
    }
    if (distributionChart) {
        distributionChart.destroy();
        distributionChart = null;
    }

    // 准备数据
    const categories = Object.keys(categoryStats);
    const correctRates = categories.map(cat => categoryStats[cat].correctRate);
    const totalCounts = categories.map(cat => categoryStats[cat].total);

    // 如果没有数据，显示空状态
    if (categories.length === 0) {
        showEmptyCharts();
        return;
    }

    // 分类正确率柱状图
    const categoryCtx = document.getElementById('categoryChart');
    if (categoryCtx) {
        categoryChart = new Chart(categoryCtx, {
            type: 'bar',
            data: {
                labels: categories,
                datasets: [{
                    label: '正确率 (%)',
                    data: correctRates,
                    backgroundColor: 'rgba(99, 102, 241, 0.8)',
                    borderColor: 'rgba(99, 102, 241, 1)',
                    borderWidth: 1,
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const category = context.label;
                                const stat = categoryStats[category];
                                return `正确率: ${context.parsed.y}% (${stat.correct}/${stat.answered})`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            callback: function(value) {
                                return value + '%';
                            }
                        }
                    },
                    x: {
                        ticks: {
                            maxRotation: 45,
                            minRotation: 0
                        }
                    }
                }
            }
        });
    }

    // 题目分布饼图
    const distributionCtx = document.getElementById('distributionChart');
    if (distributionCtx) {
        const colors = [
            '#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b',
            '#ef4444', '#ec4899', '#84cc16', '#f97316', '#6b7280'
        ];

        distributionChart = new Chart(distributionCtx, {
            type: 'doughnut',
            data: {
                labels: categories,
                datasets: [{
                    data: totalCounts,
                    backgroundColor: colors.slice(0, categories.length),
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const category = context.label;
                                const count = context.parsed;
                                const total = totalCounts.reduce((a, b) => a + b, 0);
                                const percentage = ((count / total) * 100).toFixed(1);
                                return `${category}: ${count}题 (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }
}

// 显示空图表状态
function showEmptyCharts() {
    const categoryCtx = document.getElementById('categoryChart');
    const distributionCtx = document.getElementById('distributionChart');

    if (categoryCtx) {
        const parent = categoryCtx.parentElement;
        parent.innerHTML = `
            <div style="text-align: center; padding: var(--spacing-xl);">
                <i class="fas fa-chart-bar" style="font-size: 3rem; margin-bottom: var(--spacing-md); color: var(--text-muted);"></i>
                <p style="color: var(--text-muted);">暂无数据</p>
                <p style="color: var(--text-secondary); font-size: 0.9rem;">开始答题后将显示分类正确率统计</p>
            </div>
        `;
    }

    if (distributionCtx) {
        const parent = distributionCtx.parentElement;
        parent.innerHTML = `
            <div style="text-align: center; padding: var(--spacing-xl);">
                <i class="fas fa-chart-pie" style="font-size: 3rem; margin-bottom: var(--spacing-md); color: var(--text-muted);"></i>
                <p style="color: var(--text-muted);">暂无数据</p>
                <p style="color: var(--text-secondary); font-size: 0.9rem;">导入题库后将显示题目分布统计</p>
            </div>
        `;
    }
}

// 渲染分类统计分页
function renderCategoryStatsPage(categoryStats, page = 1) {
    const entries = Object.entries(categoryStats);

    // 按答题数量排序（数量多的排在前面）
    entries.sort((a, b) => b[1].answered - a[1].answered);

    const totalItems = entries.length;
    const totalPages = Math.ceil(totalItems / statsPageSize);
    const startIndex = (page - 1) * statsPageSize;
    const endIndex = startIndex + statsPageSize;
    const pageItems = entries.slice(startIndex, endIndex);

    if (totalItems === 0) {
        return `
            <div style="text-align: center; padding: var(--spacing-xl);">
                <i class="fas fa-chart-line" style="font-size: 3rem; margin-bottom: var(--spacing-md); color: var(--text-muted);"></i>
                <p style="color: var(--text-muted);">暂无统计数据</p>
                <p style="color: var(--text-secondary); font-size: 0.9rem;">开始答题后将显示分类统计</p>
            </div>
        `;
    }

    return `
        <div style="display: flex; flex-direction: column; gap: var(--spacing-sm);">
            ${pageItems.map(([category, stat]) => `
                <div class="category-stat-item">
                    <div class="category-stat-header">
                        <div class="category-stat-name">${category}</div>
                        <div class="category-stat-badge">
                            <span class="stat-rate ${getCorrectRateClass(stat.correctRate)}">${stat.correctRate}%</span>
                        </div>
                    </div>
                    <div class="category-stat-details">
                        <div class="stat-detail">
                            <i class="fas fa-list-ul"></i>
                            <span>总题数: <strong>${stat.total}</strong></span>
                        </div>
                        <div class="stat-detail">
                            <i class="fas fa-pen"></i>
                            <span>已答题: <strong>${stat.answered}</strong></span>
                        </div>
                        <div class="stat-detail">
                            <i class="fas fa-check-circle"></i>
                            <span>正确数: <strong>${stat.correct}</strong></span>
                        </div>
                        <div class="stat-detail">
                            <i class="fas fa-times-circle"></i>
                            <span>错误数: <strong>${stat.answered - stat.correct}</strong></span>
                        </div>
                    </div>
                    <div class="category-stat-progress-section">
                        <div class="progress-label">
                            <span>正确率</span>
                            <span>${stat.correct}/${stat.answered}</span>
                        </div>
                        <div class="progress category-stat-progress">
                            <div class="progress-fill ${getProgressClass(stat.correctRate)}" style="width: ${stat.correctRate}%;"></div>
                        </div>
                    </div>
                    ${stat.answered > 0 ? `
                        <div class="category-stat-completion">
                            <div class="completion-label">
                                <span>完成度</span>
                                <span>${Math.round((stat.answered / stat.total) * 100)}%</span>
                            </div>
                            <div class="progress">
                                <div class="progress-fill completion-fill" style="width: ${(stat.answered / stat.total) * 100}%;"></div>
                            </div>
                        </div>
                    ` : ''}
                </div>
            `).join('')}
        </div>

        ${totalPages > 1 ? `
            <div class="pagination">
                <button class="pagination-btn ${page === 1 ? 'disabled' : ''}"
                        onclick="changeCategoryStatsPage(${page - 1})"
                        ${page === 1 ? 'disabled' : ''}>
                    <i class="fas fa-chevron-left"></i>
                </button>

                ${generatePageNumbers(page, totalPages).map(pageNum =>
                    pageNum === '...' ?
                    `<span class="pagination-info">...</span>` :
                    `<button class="pagination-btn ${pageNum === page ? 'active' : ''}"
                             onclick="changeCategoryStatsPage(${pageNum})">${pageNum}</button>`
                ).join('')}

                <button class="pagination-btn ${page === totalPages ? 'disabled' : ''}"
                        onclick="changeCategoryStatsPage(${page + 1})"
                        ${page === totalPages ? 'disabled' : ''}>
                    <i class="fas fa-chevron-right"></i>
                </button>

                <div class="pagination-info">
                    第 ${page} 页，共 ${totalPages} 页 (${totalItems} 项)
                </div>
            </div>
        ` : ''}
    `;
}

// 生成页码数组
function generatePageNumbers(currentPage, totalPages) {
    const pages = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
        for (let i = 1; i <= totalPages; i++) {
            pages.push(i);
        }
    } else {
        pages.push(1);

        if (currentPage > 3) {
            pages.push('...');
        }

        const start = Math.max(2, currentPage - 1);
        const end = Math.min(totalPages - 1, currentPage + 1);

        for (let i = start; i <= end; i++) {
            if (!pages.includes(i)) {
                pages.push(i);
            }
        }

        if (currentPage < totalPages - 2) {
            pages.push('...');
        }

        if (!pages.includes(totalPages)) {
            pages.push(totalPages);
        }
    }

    return pages;
}

// 切换分类统计页面
function changeCategoryStatsPage(page) {
    if (page < 1) return;

    currentStatsPage = page;
    const categoryStats = getCategoryStatistics();
    const container = document.getElementById('categoryStatsContainer');

    if (container) {
        container.innerHTML = renderCategoryStatsPage(categoryStats, currentStatsPage);
    }
}

// 获取正确率对应的样式类
function getCorrectRateClass(rate) {
    if (rate >= 90) return 'excellent';
    if (rate >= 80) return 'good';
    if (rate >= 60) return 'average';
    return 'poor';
}

// 获取进度条样式类
function getProgressClass(rate) {
    if (rate >= 90) return 'progress-excellent';
    if (rate >= 80) return 'progress-good';
    if (rate >= 60) return 'progress-average';
    return 'progress-poor';
}

// 更新分类筛选器选项
function updateCategoryFilters() {
    const categories = getCategories();
    const categoryOptions = categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');

    // 更新题库浏览页面的分类筛选器
    const browseCategoryFilter = document.getElementById('browseCategoryFilter');
    if (browseCategoryFilter) {
        const currentValue = browseCategoryFilter.value;
        browseCategoryFilter.innerHTML = `
            <option value="">全部分类</option>
            ${categoryOptions}
        `;
        // 如果当前选择的分类还存在，保持选择
        if (categories.includes(currentValue)) {
            browseCategoryFilter.value = currentValue;
        } else {
            browseCategoryFilter.value = '';
        }
    }

    // 更新练习页面的分类筛选器
    const practiceContent = document.getElementById('practiceContent');
    if (practiceContent && practiceContent.style.display !== 'none') {
        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) {
            const currentValue = categoryFilter.value;
            categoryFilter.innerHTML = `
                <option value="">全部分类</option>
                ${categoryOptions}
            `;
            // 如果当前选择的分类还存在，保持选择
            if (categories.includes(currentValue)) {
                categoryFilter.value = currentValue;
            } else {
                categoryFilter.value = '';
            }
        }
    }
}
