// 练习功能模块

// 练习相关变量已移至 app.js 中作为全局变量

// 保存当前练习设置
let currentPracticeSettings = {
    category: '',
    difficulty: '',
    questionCount: '10'
};

// 练习状态标记
let isPracticeInProgress = false;

// 初始化练习功能
function initializePractice() {
    // 这里可以添加练习功能的初始化代码
}

// 开始考试
function startPractice() {
    const category = document.getElementById('categoryFilter')?.value || '';
    const difficulty = document.getElementById('difficultyFilter')?.value || '';
    const questionCount = document.getElementById('practiceQuestionCount')?.value || '10';

    // 保存当前练习设置
    currentPracticeSettings = {
        category: category,
        difficulty: difficulty,
        questionCount: questionCount,
        isReviewMode: false
    };
    
    // 筛选题目
    let filteredQuestions = filterQuestions({
        category: category,
        difficulty: difficulty
    });

    if (filteredQuestions.length === 0) {
        customModal.alert({
            title: '没有题目',
            message: '没有符合当前筛选条件的题目，请调整筛选条件或导入更多题目。',
            type: 'info'
        });
        return;
    }

    // 随机打乱题目顺序
    filteredQuestions = shuffleArray(filteredQuestions);

    // 限制题目数量
    if (questionCount !== 'all') {
        let count;
        if (questionCount === 'custom') {
            const customInput = document.getElementById('customQuestionCount');
            count = parseInt(customInput?.value || '10');
            if (isNaN(count) || count <= 0) {
                customModal.alert({
                    title: '输入错误',
                    message: '请输入有效的题目数量（1-1000）',
                    type: 'warning'
                });
                return;
            }
            // 保存自定义数量
            currentPracticeSettings.customCount = count;
        } else {
            count = parseInt(questionCount);
        }
        filteredQuestions = filteredQuestions.slice(0, count);
    }

    // 初始化练习
    currentPracticeQuestions = filteredQuestions;
    currentQuestionIndex = 0;
    userAnswers = {};
    practiceStartTime = Date.now();
    singlePracticeMode = false;
    
    // 设置练习进行中状态
    isPracticeInProgress = true;

    // 显示练习区域
    showPracticeArea();
    startPracticeTimer();
    showQuestion();
}

// 再次练习（使用相同设置）
function restartPractice() {
    // 检查是否是错题复习模式
    if (currentPracticeSettings.isReviewMode) {
        // 重新开始错题复习
        startReview();
        return;
    }

    // 使用保存的设置重新开始考试
    const category = currentPracticeSettings.category;
    const difficulty = currentPracticeSettings.difficulty;
    const questionCount = currentPracticeSettings.questionCount;

    // 筛选题目
    let filteredQuestions = filterQuestions({
        category: category,
        difficulty: difficulty
    });

    if (filteredQuestions.length === 0) {
        customModal.alert({
            title: '没有题目',
            message: '没有符合当前筛选条件的题目，请调整筛选条件或导入更多题目。',
            type: 'info'
        });
        return;
    }

    // 随机打乱题目顺序
    filteredQuestions = shuffleArray(filteredQuestions);

    // 限制题目数量
    if (questionCount !== 'all') {
        let count;
        if (questionCount === 'custom') {
            // 对于再次练习，使用之前的自定义数量
            count = currentPracticeSettings.customCount || 10;
        } else {
            count = parseInt(questionCount);
        }
        filteredQuestions = filteredQuestions.slice(0, count);
    }

    // 初始化练习
    currentPracticeQuestions = filteredQuestions;
    currentQuestionIndex = 0;
    userAnswers = {};
    practiceStartTime = Date.now();
    singlePracticeMode = false;

    // 设置练习进行中状态
    isPracticeInProgress = true;

    // 显示练习区域
    showPracticeArea();
    startPracticeTimer();
    showQuestion();
}

// 单题练习函数已移至 app.js 中作为全局函数

// 显示练习区域
function showPracticeArea() {
    const practiceContent = document.getElementById('practiceContent');
    if (!practiceContent) return;
    
    practiceContent.innerHTML = `
        <div class="card">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--spacing-md); flex-wrap: wrap; gap: var(--spacing-md);">
                <span style="color: var(--text-secondary);">题目 <strong id="currentQuestionNum">1</strong> / <strong id="totalQuestionNum">${currentPracticeQuestions.length}</strong></span>
                <span style="color: var(--text-secondary);">用时 <strong id="practiceTimer">00:00</strong></span>
            </div>
            <div class="progress">
                <div id="practiceProgress" class="progress-fill" style="width: ${(1 / currentPracticeQuestions.length) * 100}%;"></div>
            </div>

            <div id="questionContainer" style="margin-top: var(--spacing-lg);"></div>

            <div style="display: flex; justify-content: space-between; margin-top: var(--spacing-lg); flex-wrap: wrap; gap: var(--spacing-md);">
                <button class="btn btn-secondary" onclick="previousQuestion()" id="prevBtn" ${currentQuestionIndex === 0 ? 'disabled' : ''}>
                    <i class="fas fa-arrow-left"></i> 上一题
                </button>
                <div style="display: flex; gap: var(--spacing-sm);">
                    <button class="btn btn-secondary" onclick="skipQuestion()">跳过</button>
                    <button class="btn btn-primary" onclick="nextQuestion()" id="nextBtn">
                        ${currentQuestionIndex === currentPracticeQuestions.length - 1 ? '完成练习' : '下一题'} 
                        <i class="fas fa-arrow-right"></i>
                    </button>
                </div>
            </div>
        </div>

        <div id="practiceResult" class="result-section" style="display: none;">
            <!-- 结果将通过JavaScript生成 -->
        </div>
    `;
}

// 显示单题练习
function showSingleQuestionPractice() {
    const practiceContent = document.getElementById('practiceContent');
    if (!practiceContent) return;
    
    practiceContent.innerHTML = `
        <div class="card">
            <div style="text-align: center; margin-bottom: var(--spacing-lg);">
                <h3 style="color: var(--primary-color);">单题考试模式</h3>
            </div>

            <div id="singleQuestionContainer"></div>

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
    
    showSingleQuestion();
}

// 显示当前题目
function showQuestion() {
    if (currentQuestionIndex >= currentPracticeQuestions.length) {
        finishPractice();
        return;
    }
    
    const question = currentPracticeQuestions[currentQuestionIndex];
    const container = document.getElementById('questionContainer');
    
    if (!container) return;
    
    // 更新进度信息
    document.getElementById('currentQuestionNum').textContent = currentQuestionIndex + 1;
    document.getElementById('totalQuestionNum').textContent = currentPracticeQuestions.length;
    
    const progress = ((currentQuestionIndex + 1) / currentPracticeQuestions.length) * 100;
    document.getElementById('practiceProgress').style.width = progress + '%';
    
    // 更新按钮状态
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    
    if (prevBtn) {
        prevBtn.disabled = currentQuestionIndex === 0;
    }
    
    if (nextBtn) {
        nextBtn.innerHTML = currentQuestionIndex === currentPracticeQuestions.length - 1 ? 
            '完成练习 <i class="fas fa-check"></i>' : 
            '下一题 <i class="fas fa-arrow-right"></i>';
    }
    
    // 渲染题目
    container.innerHTML = renderQuestionContent(question, false);
}

// 显示单题
function showSingleQuestion() {
    const container = document.getElementById('singleQuestionContainer');
    if (!container || !singleQuestion) return;
    
    container.innerHTML = renderQuestionContent(singleQuestion, true);
}

// 渲染题目内容
function renderQuestionContent(question, isSingleMode, isReviewMode = false) {
    const userAnswer = isSingleMode ? singleQuestionAnswer : userAnswers[question.id];

    let optionsHtml = '';

    // 填空题特殊处理
    if (question.type === 'fill') {
        return renderFillQuestion(question, userAnswer, isSingleMode, isReviewMode);
    }
    
    if (question.type === 'single') {
        optionsHtml = question.options.map((option, index) => {
            const isSelected = isSingleMode ?
                (singleQuestionAnswer === option) :
                (userAnswer && userAnswer.answer === option);

            const clickHandler = isReviewMode ? 'selectReviewOption' : (isSingleMode ? 'selectSingleOption' : 'selectOption');

            return `
                <div class="option ${isSelected ? 'selected' : ''}" onclick="${clickHandler}('${question.id}', '${option}', 'single')">
                    <input type="radio" name="q${question.id}" value="${option}" ${isSelected ? 'checked' : ''}>
                    <label style="cursor: pointer; margin-left: var(--spacing-sm);">${option}</label>
                </div>
            `;
        }).join('');
    } else if (question.type === 'multiple') {
        optionsHtml = question.options.map((option, index) => {
            const isSelected = isSingleMode ?
                (Array.isArray(singleQuestionAnswer) && singleQuestionAnswer.includes(option)) :
                (userAnswer && Array.isArray(userAnswer.answer) && userAnswer.answer.includes(option));

            const clickHandler = isReviewMode ? 'selectReviewMultipleOption' : (isSingleMode ? 'selectSingleMultipleOption' : 'selectMultipleOption');

            return `
                <div class="option ${isSelected ? 'selected' : ''}" onclick="${clickHandler}('${question.id}', '${option}')">
                    <input type="checkbox" name="q${question.id}" value="${option}" ${isSelected ? 'checked' : ''}>
                    <label style="cursor: pointer; margin-left: var(--spacing-sm);">${option}</label>
                </div>
            `;
        }).join('');
    } else if (question.type === 'judge') {
        const trueSelected = isSingleMode ?
            (singleQuestionAnswer === '正确') :
            (userAnswer && userAnswer.answer === '正确');
        const falseSelected = isSingleMode ?
            (singleQuestionAnswer === '错误') :
            (userAnswer && userAnswer.answer === '错误');

        const clickHandler = isReviewMode ? 'selectReviewOption' : (isSingleMode ? 'selectSingleOption' : 'selectOption');

        optionsHtml = `
            <div class="option ${trueSelected ? 'selected' : ''}" onclick="${clickHandler}('${question.id}', '正确', 'judge')">
                <input type="radio" name="q${question.id}" value="正确" ${trueSelected ? 'checked' : ''}>
                <label style="cursor: pointer; margin-left: var(--spacing-sm);">正确</label>
            </div>
            <div class="option ${falseSelected ? 'selected' : ''}" onclick="${clickHandler}('${question.id}', '错误', 'judge')">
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

// 渲染填空题
function renderFillQuestion(question, userAnswer, isSingleMode, isReviewMode = false) {
    // 解析题目内容中的空格标记 _____
    const content = question.content || '';
    const blanks = content.match(/_{3,}/g) || []; // 匹配3个或更多下划线
    const blankCount = blanks.length;

    // 如果没有找到空格标记，使用 answer 数组的长度
    const actualBlankCount = blankCount > 0 ? blankCount : (Array.isArray(question.answer) ? question.answer.length : 1);

    // 获取用户答案
    const userAnswers = Array.isArray(userAnswer) ? userAnswer : (userAnswer ? [userAnswer] : []);

    // 生成填空内容
    let fillContent = content;
    let blankIndex = 0;

    // 替换下划线为输入框
    fillContent = fillContent.replace(/_{3,}/g, () => {
        const value = userAnswers[blankIndex] || '';
        const inputId = `fill-blank-${blankIndex}`;
        const disabled = isReviewMode ? 'disabled' : '';

        const input = `<input type="text"
                             class="fill-blank"
                             id="${inputId}"
                             value="${value}"
                             placeholder="请填入答案"
                             ${disabled}
                             onchange="updateFillAnswer(${blankIndex}, this.value, ${isSingleMode})"
                             onkeyup="updateFillAnswer(${blankIndex}, this.value, ${isSingleMode})">`;
        blankIndex++;
        return input;
    });

    // 如果没有下划线标记，在内容后面添加输入框
    if (blankCount === 0) {
        for (let i = 0; i < actualBlankCount; i++) {
            const value = userAnswers[i] || '';
            const inputId = `fill-blank-${i}`;
            const disabled = isReviewMode ? 'disabled' : '';

            fillContent += `<br><br>第${i + 1}空：<input type="text"
                                                      class="fill-blank"
                                                      id="${inputId}"
                                                      value="${value}"
                                                      placeholder="请填入答案"
                                                      ${disabled}
                                                      onchange="updateFillAnswer(${i}, this.value, ${isSingleMode})"
                                                      onkeyup="updateFillAnswer(${i}, this.value, ${isSingleMode})">`;
        }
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
        <div class="fill-question">
            <div class="fill-content">${fillContent}</div>
        </div>
    `;
}

// 更新填空题答案
function updateFillAnswer(blankIndex, value, isSingleMode) {
    if (isSingleMode) {
        // 单题模式
        if (!Array.isArray(singleQuestionAnswer)) {
            singleQuestionAnswer = [];
        }
        singleQuestionAnswer[blankIndex] = value;
    } else {
        // 批量考试模式
        const currentQuestion = currentPracticeQuestions[currentQuestionIndex];
        if (!userAnswers[currentQuestion.id]) {
            userAnswers[currentQuestion.id] = { answer: [] };
        }
        if (!Array.isArray(userAnswers[currentQuestion.id].answer)) {
            userAnswers[currentQuestion.id].answer = [];
        }
        userAnswers[currentQuestion.id].answer[blankIndex] = value;
    }
}

// 选择选项（批量练习）
function selectOption(questionId, option, type) {
    if (singlePracticeMode) return;

    if (type === 'single' || type === 'judge') {
        userAnswers[questionId] = { answer: option };

        // 更新UI
        const container = document.getElementById('questionContainer');
        if (container) {
            container.querySelectorAll('.option').forEach(opt => opt.classList.remove('selected'));
            // 找到被点击的选项并添加选中状态
            const clickedOption = container.querySelector(`[onclick*="'${option}'"]`);
            if (clickedOption) {
                clickedOption.classList.add('selected');
                const radio = clickedOption.querySelector('input');
                if (radio) radio.checked = true;
            }
        }
    }
}

// 选择多选项（批量练习）
function selectMultipleOption(questionId, option) {
    if (singlePracticeMode) return;

    if (!userAnswers[questionId]) {
        userAnswers[questionId] = { answer: [] };
    }

    const answers = userAnswers[questionId].answer;
    const index = answers.indexOf(option);
    const container = document.getElementById('questionContainer');

    if (container) {
        const clickedOption = container.querySelector(`[onclick*="'${option}'"]`);
        if (clickedOption) {
            if (index > -1) {
                answers.splice(index, 1);
                clickedOption.classList.remove('selected');
                const checkbox = clickedOption.querySelector('input');
                if (checkbox) checkbox.checked = false;
            } else {
                answers.push(option);
                clickedOption.classList.add('selected');
                const checkbox = clickedOption.querySelector('input');
                if (checkbox) checkbox.checked = true;
            }
        }
    }
}

// 选择选项（单题练习）
function selectSingleOption(questionId, option, type) {
    singleQuestionAnswer = option;

    // 更新UI
    const container = document.getElementById('singleQuestionContainer');
    if (container) {
        container.querySelectorAll('.option').forEach(opt => opt.classList.remove('selected'));
        const clickedOption = container.querySelector(`[onclick*="'${option}'"]`);
        if (clickedOption) {
            clickedOption.classList.add('selected');
            const radio = clickedOption.querySelector('input');
            if (radio) radio.checked = true;
        }
    }
}

// 选择多选项（单题练习）
function selectSingleMultipleOption(questionId, option) {
    if (!Array.isArray(singleQuestionAnswer)) {
        singleQuestionAnswer = [];
    }

    const index = singleQuestionAnswer.indexOf(option);
    const container = document.getElementById('singleQuestionContainer');

    if (container) {
        const clickedOption = container.querySelector(`[onclick*="'${option}'"]`);
        if (clickedOption) {
            if (index > -1) {
                singleQuestionAnswer.splice(index, 1);
                clickedOption.classList.remove('selected');
                const checkbox = clickedOption.querySelector('input');
                if (checkbox) checkbox.checked = false;
            } else {
                singleQuestionAnswer.push(option);
                clickedOption.classList.add('selected');
                const checkbox = clickedOption.querySelector('input');
                if (checkbox) checkbox.checked = true;
            }
        }
    }
}

// 上一题
function previousQuestion() {
    if (currentQuestionIndex > 0) {
        currentQuestionIndex--;
        showQuestion();
    }
}

// 下一题
function nextQuestion() {
    if (currentQuestionIndex < currentPracticeQuestions.length - 1) {
        currentQuestionIndex++;
        showQuestion();
    } else {
        finishPractice();
    }
}

// 跳过题目
function skipQuestion() {
    nextQuestion();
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
    if (!resultContainer || !singleQuestion) return;
    
    // 判断答案是否正确
    let isCorrect = false;
    if (singleQuestion.type === 'judge') {
        isCorrect = compareJudgeAnswers(singleQuestionAnswer, singleQuestion.answer);
    } else if (singleQuestion.type === 'single') {
        const correctLetter = extractOptionLetter(singleQuestion.answer);
        const userLetter = extractOptionLetter(singleQuestionAnswer);
        isCorrect = correctLetter === userLetter;
    } else if (singleQuestion.type === 'multiple') {
        const correctAnswers = Array.isArray(singleQuestion.answer) ? singleQuestion.answer : [singleQuestion.answer];
        const userAnswers = Array.isArray(singleQuestionAnswer) ? singleQuestionAnswer : [singleQuestionAnswer];

        const correctLetters = correctAnswers.map(ans => extractOptionLetter(ans)).sort();
        const userLetters = userAnswers.map(ans => extractOptionLetter(ans)).sort();

        isCorrect = correctLetters.length === userLetters.length &&
                   correctLetters.every((letter, index) => letter === userLetters[index]);
    } else if (singleQuestion.type === 'fill') {
        const userAnswers = Array.isArray(singleQuestionAnswer) ? singleQuestionAnswer : [singleQuestionAnswer];
        const correctAnswers = Array.isArray(singleQuestion.answer) ? singleQuestion.answer : [singleQuestion.answer];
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
                        <span>${formatAnswerDisplay(singleQuestion.answer, singleQuestion.type)}</span>
                    </div>
                    ${singleQuestion.explanation ? `
                        <div style="color: var(--text-secondary); font-size: 0.9rem; line-height: 1.5;">
                            <strong>解析：</strong>${singleQuestion.explanation}
                        </div>
                    ` : ''}
                </div>

                <!-- AI详细解析区域 -->
                <div id="aiExplanationArea" style="margin: var(--spacing-lg) 0;">
                    <button class="btn btn-success ai-btn" onclick="generateAIExplanation('${singleQuestion.id}', '${singleQuestionAnswer}', ${isCorrect})" ${!aiService || !aiService.isAvailable ? 'disabled' : ''}>
                        <i class="fas fa-robot"></i> AI详细解析
                    </button>
                    ${!aiService || !aiService.isAvailable ? '<p style="color: var(--error-color); font-size: 0.85rem; margin-top: var(--spacing-xs);"><i class="fas fa-exclamation-triangle"></i> AI服务未连接</p>' : ''}
                </div>

                <div style="margin-top: var(--spacing-lg);">
                    <button class="btn btn-primary" onclick="updatePracticePage()">
                        <i class="fas fa-arrow-left"></i> 返回练习
                    </button>
                    <button class="btn btn-secondary" onclick="showTab('browse')" style="margin-left: var(--spacing-md);">
                        <i class="fas fa-list"></i> 题库浏览
                    </button>
                </div>
            </div>
        </div>
    `;
    
    // 隐藏提交按钮
    document.getElementById('submitSingleBtn').style.display = 'none';
}

// AI详细解析功能
async function generateAIExplanation(questionId, userAnswer, isCorrect) {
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

// 显示AI解析模态框
function showAIExplanationModal(question, userAnswer, isCorrect, explanation) {
    const modal = createAIModal('🤖 AI详细解析', `
        <div class="ai-explanation-content">
            <!-- 题目信息概览 -->
            <div style="background: var(--secondary-color); padding: var(--spacing-lg); border-radius: var(--radius-md); margin-bottom: var(--spacing-xl);">
                <h4 style="color: var(--primary-color); margin-bottom: var(--spacing-md);">
                    <i class="fas fa-question-circle"></i> 题目概览
                </h4>
                <div style="margin-bottom: var(--spacing-sm);">
                    <strong>题目：</strong>${question.title}
                </div>
                <div style="margin-bottom: var(--spacing-sm);">
                    <strong>您的答案：</strong>
                    <span style="color: ${isCorrect ? 'var(--success-color)' : 'var(--error-color)'}; font-weight: 600;">
                        ${userAnswer}
                    </span>
                </div>
                <div style="margin-bottom: var(--spacing-sm);">
                    <strong>正确答案：</strong>
                    <span style="color: var(--success-color); font-weight: 600;">
                        ${question.answer}
                    </span>
                </div>
                <div>
                    <strong>答题结果：</strong>
                    <span style="color: ${isCorrect ? 'var(--success-color)' : 'var(--error-color)'}; font-weight: 600;">
                        ${isCorrect ? '✅ 正确' : '❌ 错误'}
                    </span>
                </div>
            </div>

            <!-- AI解析内容 -->
            ${explanation.summary ? `
                <div style="background: linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1)); padding: var(--spacing-lg); border-radius: var(--radius-md); margin-bottom: var(--spacing-lg); border-left: 4px solid var(--primary-color);">
                    <h4 style="color: var(--primary-color); margin-bottom: var(--spacing-md);">
                        <i class="fas fa-lightbulb"></i> 核心要点
                    </h4>
                    <p style="font-size: 1.1rem; font-weight: 500; margin: 0; line-height: 1.6;">
                        ${explanation.summary}
                    </p>
                </div>
            ` : ''}

            ${explanation.detailedExplanation ? `
                <div style="margin-bottom: var(--spacing-xl);">
                    <h4 style="color: var(--primary-color); margin-bottom: var(--spacing-md);">
                        <i class="fas fa-book-open"></i> 详细解释
                    </h4>
                    <div style="background: white; padding: var(--spacing-lg); border-radius: var(--radius-md); border: 1px solid var(--border-color); line-height: 1.7;">
                        ${explanation.detailedExplanation.replace(/\\n/g, '<br>')}
                    </div>
                </div>
            ` : ''}

            ${explanation.realWorldExample ? `
                <div style="margin-bottom: var(--spacing-xl);">
                    <h4 style="color: var(--success-color); margin-bottom: var(--spacing-md);">
                        <i class="fas fa-briefcase"></i> 实际工作场景
                    </h4>
                    <div style="background: rgba(72, 187, 120, 0.1); padding: var(--spacing-lg); border-radius: var(--radius-md); border-left: 4px solid var(--success-color); line-height: 1.7;">
                        ${explanation.realWorldExample.replace(/\\n/g, '<br>')}
                    </div>
                </div>
            ` : ''}

            ${explanation.keyPoints && explanation.keyPoints.length > 0 ? `
                <div style="margin-bottom: var(--spacing-xl);">
                    <h4 style="color: var(--warning-color); margin-bottom: var(--spacing-md);">
                        <i class="fas fa-key"></i> 关键要点
                    </h4>
                    <ul style="background: rgba(237, 137, 54, 0.1); padding: var(--spacing-lg); border-radius: var(--radius-md); border-left: 4px solid var(--warning-color); line-height: 1.7;">
                        ${explanation.keyPoints.map(point => `<li style="margin-bottom: var(--spacing-sm);">${point}</li>`).join('')}
                    </ul>
                </div>
            ` : ''}

            ${explanation.memoryTips ? `
                <div style="margin-bottom: var(--spacing-xl);">
                    <h4 style="color: var(--info-color); margin-bottom: var(--spacing-md);">
                        <i class="fas fa-brain"></i> 记忆技巧
                    </h4>
                    <div style="background: rgba(59, 130, 246, 0.1); padding: var(--spacing-lg); border-radius: var(--radius-md); border-left: 4px solid var(--info-color); line-height: 1.7;">
                        ${explanation.memoryTips.replace(/\\n/g, '<br>')}
                    </div>
                </div>
            ` : ''}

            ${explanation.commonMistakes ? `
                <div style="margin-bottom: var(--spacing-xl);">
                    <h4 style="color: var(--error-color); margin-bottom: var(--spacing-md);">
                        <i class="fas fa-exclamation-triangle"></i> 常见错误
                    </h4>
                    <div style="background: rgba(245, 101, 101, 0.1); padding: var(--spacing-lg); border-radius: var(--radius-md); border-left: 4px solid var(--error-color); line-height: 1.7;">
                        ${explanation.commonMistakes.replace(/\\n/g, '<br>')}
                    </div>
                </div>
            ` : ''}

            ${explanation.relatedConcepts && explanation.relatedConcepts.length > 0 ? `
                <div style="margin-bottom: var(--spacing-xl);">
                    <h4 style="color: var(--primary-color); margin-bottom: var(--spacing-md);">
                        <i class="fas fa-link"></i> 相关概念
                    </h4>
                    <div style="display: flex; flex-wrap: wrap; gap: var(--spacing-sm);">
                        ${explanation.relatedConcepts.map(concept => `
                            <span style="background: var(--primary-color); color: white; padding: var(--spacing-xs) var(--spacing-sm); border-radius: var(--radius-sm); font-size: 0.9rem;">
                                ${concept}
                            </span>
                        `).join('')}
                    </div>
                </div>
            ` : ''}

            ${explanation.practicalAdvice ? `
                <div style="margin-bottom: var(--spacing-lg);">
                    <h4 style="color: var(--success-color); margin-bottom: var(--spacing-md);">
                        <i class="fas fa-thumbs-up"></i> 实用建议
                    </h4>
                    <div style="background: rgba(72, 187, 120, 0.1); padding: var(--spacing-lg); border-radius: var(--radius-md); border-left: 4px solid var(--success-color); line-height: 1.7;">
                        ${explanation.practicalAdvice.replace(/\\n/g, '<br>')}
                    </div>
                </div>
            ` : ''}

            <!-- 操作按钮 -->
            <div style="text-align: center; padding-top: var(--spacing-lg); border-top: 1px solid var(--border-color);">
                <button class="btn btn-primary" onclick="closeAIModal()">
                    <i class="fas fa-check"></i> 我明白了
                </button>
            </div>
        </div>
    `);
}

// 生成详细回顾内容
function generateDetailedReview() {
    if (!currentPracticeQuestions || currentPracticeQuestions.length === 0) {
        return '<p style="text-align: center; color: var(--text-muted);">没有题目可以回顾</p>';
    }

    let reviewHTML = '';

    currentPracticeQuestions.forEach((question, index) => {
        const userAnswer = userAnswers[question.id];
        let isCorrect = false;
        let userAnswerText = '未作答';
        let statusIcon = '⏭️';
        let statusColor = 'var(--warning-color)';
        let statusText = '跳过';

        if (userAnswer) {
            userAnswerText = formatAnswerDisplay(userAnswer.answer, question.type);

            // 判断答案是否正确
            if (question.type === 'judge') {
                isCorrect = compareJudgeAnswers(userAnswer.answer, question.answer);
            } else if (question.type === 'single') {
                const correctLetter = extractOptionLetter(question.answer);
                const userLetter = extractOptionLetter(userAnswer.answer);
                isCorrect = correctLetter === userLetter;
            } else if (question.type === 'multiple') {
                const correctAnswers = Array.isArray(question.answer) ? question.answer : [question.answer];
                const userAnswers = Array.isArray(userAnswer.answer) ? userAnswer.answer : [userAnswer.answer];
                isCorrect = compareMultipleAnswers(userAnswers, correctAnswers);
            } else if (question.type === 'fill') {
                const userAnswers = Array.isArray(userAnswer.answer) ? userAnswer.answer : [userAnswer.answer];
                const correctAnswers = Array.isArray(question.answer) ? question.answer : [question.answer];
                isCorrect = compareFillAnswers(userAnswers, correctAnswers);
            }

            if (isCorrect) {
                statusIcon = '✅';
                statusColor = 'var(--success-color)';
                statusText = '正确';
            } else {
                statusIcon = '❌';
                statusColor = 'var(--error-color)';
                statusText = '错误';
            }
        }

        reviewHTML += `
            <div class="review-question-card" style="
                background: white;
                border: 1px solid var(--border-color);
                border-radius: var(--radius-md);
                padding: var(--spacing-lg);
                margin-bottom: var(--spacing-lg);
                box-shadow: var(--shadow-sm);
                transition: all 0.3s ease;
            ">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: var(--spacing-md);">
                    <div style="flex: 1;">
                        <h4 style="color: var(--primary-color); margin-bottom: var(--spacing-sm);">
                            第${index + 1}题: ${question.title}
                        </h4>
                        <p style="color: var(--text-secondary); margin-bottom: var(--spacing-md);">
                            ${question.content}
                        </p>
                        ${question.options ? `
                            <div style="margin-bottom: var(--spacing-md);">
                                ${question.options.map(option => `
                                    <div style="padding: var(--spacing-xs) 0; color: var(--text-secondary);">
                                        ${option}
                                    </div>
                                `).join('')}
                            </div>
                        ` : ''}
                    </div>
                    <div style="text-align: center; margin-left: var(--spacing-md);">
                        <div style="font-size: 2rem; margin-bottom: var(--spacing-xs);">
                            ${statusIcon}
                        </div>
                        <div style="color: ${statusColor}; font-weight: 600; font-size: 0.9rem;">
                            ${statusText}
                        </div>
                    </div>
                </div>

                <div style="background: var(--secondary-color); padding: var(--spacing-md); border-radius: var(--radius-sm); margin-bottom: var(--spacing-md);">
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--spacing-md);">
                        <div>
                            <span style="color: ${isCorrect ? 'var(--success-color)' : 'var(--error-color)'}; font-weight: 600;">
                                您的答案：
                            </span>
                            <span>${userAnswerText}</span>
                        </div>
                        <div>
                            <span style="color: var(--success-color); font-weight: 600;">
                                正确答案：
                            </span>
                            <span>${formatAnswerDisplay(question.answer, question.type)}</span>
                        </div>
                    </div>
                    ${question.explanation ? `
                        <div style="margin-top: var(--spacing-md); padding-top: var(--spacing-md); border-top: 1px solid var(--border-color);">
                            <strong style="color: var(--primary-color);">解析：</strong>
                            <span style="color: var(--text-secondary);">${question.explanation}</span>
                        </div>
                    ` : ''}
                </div>

                <div style="display: flex; gap: var(--spacing-sm); justify-content: center; flex-wrap: wrap;">
                    <button class="btn btn-success ai-btn" onclick="generateAIExplanationForReview('${question.id}', '${userAnswerText}', ${isCorrect})" ${!aiService || !aiService.isAvailable ? 'disabled' : ''}>
                        <i class="fas fa-robot"></i> AI详细解析
                    </button>
                    ${!isCorrect && userAnswer ? `
                        <button class="btn btn-warning" onclick="addToWrongQuestions('${question.id}')">
                            <i class="fas fa-bookmark"></i> 加入错题本
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
    });

    return reviewHTML;
}

// 为回顾页面生成AI解析
async function generateAIExplanationForReview(questionId, userAnswer, isCorrect) {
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

// 添加到错题本
function addToWrongQuestions(questionId) {
    const question = questions.find(q => q.id === questionId);
    if (!question) {
        showNotification('找不到题目', 'error');
        return;
    }

    // 获取现有错题记录
    let wrongQuestions = JSON.parse(localStorage.getItem('wrongQuestions') || '[]');

    // 检查是否已存在
    if (wrongQuestions.some(q => q.id === questionId)) {
        showNotification('该题目已在错题本中', 'warning');
        return;
    }

    // 添加到错题本
    wrongQuestions.push({
        ...question,
        addedTime: Date.now(),
        reviewCount: 0
    });

    localStorage.setItem('wrongQuestions', JSON.stringify(wrongQuestions));
    showNotification('已添加到错题本', 'success');
}



// 练习特定题目
function practiceSpecificQuestion(questionId) {
    const question = questions.find(q => q.id === questionId);
    if (!question) {
        showNotification('找不到题目', 'error');
        return;
    }

    // 设置单题练习
    singleQuestion = question;
    singleQuestionAnswer = '';

    // 切换到练习页面
    showTab('practice');
    showSingleQuestionPractice();
}

// 开始考试计时器
function startPracticeTimer() {
    if (practiceTimer) {
        clearInterval(practiceTimer);
    }

    practiceTimer = setInterval(() => {
        const elapsed = Date.now() - practiceStartTime;

        // 更新普通练习的计时器
        const timerElement = document.getElementById('practiceTimer');
        if (timerElement) {
            timerElement.textContent = formatTimeMMSS(elapsed);
        }

        // 更新错题复习的计时器
        const reviewTimerElement = document.getElementById('reviewTimer');
        if (reviewTimerElement) {
            reviewTimerElement.textContent = formatTimeMMSS(elapsed);
        }
    }, 1000);
}

// 停止练习计时器
function stopPracticeTimer() {
    if (practiceTimer) {
        clearInterval(practiceTimer);
        practiceTimer = null;
    }
}

// 完成练习
function finishPractice() {
    // 清除练习进行中状态
    isPracticeInProgress = false;

    stopPracticeTimer();

    // 计算结果
    const totalQuestions = currentPracticeQuestions.length;
    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;
    const totalTime = Date.now() - practiceStartTime;

    currentPracticeQuestions.forEach(question => {
        const userAnswer = userAnswers[question.id];
        if (userAnswer) {
            let isCorrect = false;

            if (question.type === 'judge') {
                isCorrect = compareJudgeAnswers(userAnswer.answer, question.answer);
            } else if (question.type === 'single') {
                const correctLetter = extractOptionLetter(question.answer);
                const userLetter = extractOptionLetter(userAnswer.answer);
                isCorrect = correctLetter === userLetter;
            } else if (question.type === 'multiple') {
                const correctAnswers = Array.isArray(question.answer) ? question.answer : [question.answer];
                const userAnswerArray = userAnswer.answer || [];

                const correctLetters = correctAnswers.map(ans => extractOptionLetter(ans)).sort();
                const userLetters = userAnswerArray.map(ans => extractOptionLetter(ans)).sort();

                isCorrect = correctLetters.length === userLetters.length &&
                           correctLetters.every((letter, index) => letter === userLetters[index]);
            } else if (question.type === 'fill') {
                const userAnswers = Array.isArray(userAnswer.answer) ? userAnswer.answer : [userAnswer.answer];
                const correctAnswers = Array.isArray(question.answer) ? question.answer : [question.answer];
                isCorrect = compareFillAnswers(userAnswers, correctAnswers);
            }

            if (isCorrect) {
                correctCount++;
            } else {
                wrongCount++;
            }

            // 记录答题结果
            recordAnswer(question.id, userAnswer.answer, isCorrect, 0);
        } else {
            // 没有答案的题目算作跳过
            skippedCount++;
        }
    });

    const correctRate = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    // 显示结果
    showPracticeResult(totalQuestions, correctCount, wrongCount, skippedCount, correctRate, totalTime);

    // 刷新所有页面数据（在显示结果之后）
    updateDashboard();
    updateStatsPage();
}

// 显示练习结果
function showPracticeResult(total, correct, wrong, skipped, rate, time) {
    const practiceArea = document.querySelector('#practiceContent .card');
    const resultArea = document.getElementById('practiceResult');



    if (practiceArea) {
        practiceArea.style.display = 'none';
    }

    if (resultArea) {
        resultArea.style.display = 'block';
        resultArea.innerHTML = `
            <div class="score-circle">${rate}%</div>
            <h2 style="color: var(--primary-color); margin-bottom: var(--spacing-lg);">练习完成！</h2>

            <div class="stats-grid-single-row">
                <div class="stat-card">
                    <div class="stat-number">${total}</div>
                    <div class="stat-label">总题数</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number" style="color: #28a745;">${correct}</div>
                    <div class="stat-label">正确数</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number" style="color: #dc3545;">${wrong}</div>
                    <div class="stat-label">错误数</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number" style="color: #ffc107;">${skipped}</div>
                    <div class="stat-label">跳过数</div>
                </div>
            </div>

            <div class="stats-grid-single-row">
                <div class="stat-card">
                    <div class="stat-number">${formatTime(time)}</div>
                    <div class="stat-label">用时</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${rate}%</div>
                    <div class="stat-label">正确率</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${total > 0 ? Math.round((correct / total) * 100) : 0}%</div>
                    <div class="stat-label">完成率</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${total > 0 ? (time / total / 1000).toFixed(1) : 0}s</div>
                    <div class="stat-label">平均用时</div>
                </div>
            </div>

            <!-- 题目详细回顾区域 -->
            <div style="margin: var(--spacing-xl) 0;">
                <h3 style="color: var(--primary-color); margin-bottom: var(--spacing-lg); text-align: center;">
                    <i class="fas fa-list-alt"></i> 题目详细回顾
                </h3>
                <div id="detailedReviewContainer">
                    ${generateDetailedReview()}
                </div>
            </div>

            <div style="text-align: center;">
                <button class="btn btn-primary btn-large" onclick="restartPractice()" style="margin-right: var(--spacing-md);">
                    <i class="fas fa-redo"></i> 再次练习
                </button>
                <button class="btn btn-secondary btn-large" onclick="showTab('review')">
                    <i class="fas fa-history"></i> 错题回顾
                </button>
            </div>
        `;
    } else {
        // 如果找不到结果区域，创建一个新的
        const practiceContent = document.getElementById('practiceContent');
        if (practiceContent) {
            practiceContent.innerHTML += `
                <div id="practiceResult" class="result-section" style="display: block; margin-top: var(--spacing-lg);">
                    <div class="score-circle">${rate}%</div>
                    <h2 style="color: var(--primary-color); margin-bottom: var(--spacing-lg);">练习完成！</h2>

                    <div class="stats-grid-single-row">
                        <div class="stat-card">
                            <div class="stat-number">${total}</div>
                            <div class="stat-label">总题数</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-number" style="color: #28a745;">${correct}</div>
                            <div class="stat-label">正确数</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-number" style="color: #dc3545;">${wrong}</div>
                            <div class="stat-label">错误数</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-number" style="color: #ffc107;">${skipped}</div>
                            <div class="stat-label">跳过数</div>
                        </div>
                    </div>

                    <div class="stats-grid-single-row">
                        <div class="stat-card">
                            <div class="stat-number">${formatTime ? formatTime(time) : '0秒'}</div>
                            <div class="stat-label">用时</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-number">${rate}%</div>
                            <div class="stat-label">正确率</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-number">${total > 0 ? Math.round(((correct + wrong) / total) * 100) : 0}%</div>
                            <div class="stat-label">完成率</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-number">${total > 0 ? (time / total / 1000).toFixed(1) : 0}s</div>
                            <div class="stat-label">平均用时</div>
                        </div>
                    </div>

                    <div style="text-align: center;">
                        <button class="btn btn-primary btn-large" onclick="restartPractice()" style="margin-right: var(--spacing-md);">
                            <i class="fas fa-redo"></i> 再次练习
                        </button>
                        <button class="btn btn-secondary btn-large" onclick="showTab('review')">
                            <i class="fas fa-history"></i> 错题回顾
                        </button>
                    </div>
                </div>
            `;
        }
    }
}

// 开始错题复习
function startReview() {
    const wrongQuestions = userData.wrongQuestions.map(id =>
        questions.find(q => q.id === id)
    ).filter(q => q);

    if (wrongQuestions.length === 0) {
        showNotification('没有错题需要复习', 'info');
        return;
    }

    // 保存错题复习设置
    currentPracticeSettings = {
        category: '',
        difficulty: '',
        questionCount: 'all',
        isReviewMode: true
    };

    // 使用错题开始考试
    currentPracticeQuestions = shuffleArray(wrongQuestions);
    currentQuestionIndex = 0;
    userAnswers = {};
    practiceStartTime = Date.now();
    singlePracticeMode = false;

    // 设置练习进行中状态
    isPracticeInProgress = true;

    // 显示开始提示
    showNotification(`开始错题复习，共 ${wrongQuestions.length} 道题目`, 'success');

    // 在错题回顾页面显示练习区域
    showReviewPracticeArea();
    startPracticeTimer();
    showReviewQuestion();
}

// 在错题回顾页面显示练习区域
function showReviewPracticeArea() {
    const reviewContent = document.getElementById('reviewContent');
    if (!reviewContent) return;

    // 隐藏错题列表，显示练习区域
    reviewContent.innerHTML = `
        <div class="card" style="margin-bottom: var(--spacing-lg);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--spacing-md);">
                <div>
                    <h3 style="color: var(--primary-color); margin: 0;">错题复习进行中</h3>
                    <p style="color: var(--text-secondary); margin: var(--spacing-xs) 0 0 0;">
                        第 <span id="reviewCurrentQuestion">1</span> 题 / 共 <span id="reviewTotalQuestions">${currentPracticeQuestions.length}</span> 题
                    </p>
                </div>
                <div style="display: flex; gap: var(--spacing-md); align-items: center;">
                    <div id="reviewTimer" style="color: var(--primary-color); font-weight: bold;">00:00</div>
                    <button class="btn btn-secondary" onclick="exitReviewPractice()">
                        <i class="fas fa-times"></i> 退出复习
                    </button>
                </div>
            </div>
        </div>

        <div id="reviewQuestionContainer" class="card">
            <!-- 题目内容将在这里显示 -->
        </div>

        <div id="reviewResult" class="result-section" style="display: none;">
            <!-- 复习结果将在这里显示 -->
        </div>
    `;
}

// 在错题回顾页面显示题目
function showReviewQuestion() {
    const questionContainer = document.getElementById('reviewQuestionContainer');
    const currentQuestionSpan = document.getElementById('reviewCurrentQuestion');

    if (!questionContainer || !currentPracticeQuestions || currentQuestionIndex >= currentPracticeQuestions.length) {
        return;
    }

    const question = currentPracticeQuestions[currentQuestionIndex];
    if (!question) return;

    // 更新题目计数
    if (currentQuestionSpan) {
        currentQuestionSpan.textContent = currentQuestionIndex + 1;
    }

    // 渲染题目内容
    questionContainer.innerHTML = `
        ${renderQuestionContent(question, false, true)}

        <div style="text-align: center; margin-top: var(--spacing-lg);">
            <button class="btn btn-primary btn-large" onclick="submitReviewAnswer()">
                <i class="fas fa-check"></i> 提交答案
            </button>
        </div>
    `;
}

// 退出错题复习
function exitReviewPractice() {
    isPracticeInProgress = false;
    stopPracticeTimer();

    // 重新显示错题回顾页面
    updateReviewPage();

    showNotification('已退出错题复习', 'info');
}

// 错题复习模式的下一题
function nextReviewQuestion() {
    currentQuestionIndex++;

    if (currentQuestionIndex >= currentPracticeQuestions.length) {
        // 复习完成
        finishReviewPractice();
    } else {
        showReviewQuestion();
    }
}

// 完成错题复习
function finishReviewPractice() {
    isPracticeInProgress = false;
    stopPracticeTimer();

    // 计算结果
    const totalQuestions = currentPracticeQuestions.length;
    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;
    const totalTime = Date.now() - practiceStartTime;

    currentPracticeQuestions.forEach(question => {
        const userAnswer = userAnswers[question.id];
        if (userAnswer) {
            let isCorrect = false;

            if (question.type === 'judge') {
                isCorrect = compareJudgeAnswers(userAnswer.answer, question.answer);
            } else if (question.type === 'single') {
                const correctLetter = extractOptionLetter(question.answer);
                const userLetter = extractOptionLetter(userAnswer.answer);
                isCorrect = correctLetter === userLetter;
            } else if (question.type === 'multiple') {
                const correctAnswers = Array.isArray(question.answer) ? question.answer : [question.answer];
                const userAnswerArray = userAnswer.answer || [];

                const correctLetters = correctAnswers.map(ans => extractOptionLetter(ans)).sort();
                const userLetters = userAnswerArray.map(ans => extractOptionLetter(ans)).sort();

                isCorrect = correctLetters.length === userLetters.length &&
                           correctLetters.every((letter, index) => letter === userLetters[index]);
            } else if (question.type === 'fill') {
                const userAnswers = Array.isArray(userAnswer.answer) ? userAnswer.answer : [userAnswer.answer];
                const correctAnswers = Array.isArray(question.answer) ? question.answer : [question.answer];
                isCorrect = compareFillAnswers(userAnswers, correctAnswers);
            }

            if (isCorrect) {
                correctCount++;
            } else {
                wrongCount++;
            }

            // 记录答题结果
            recordAnswer(question.id, userAnswer.answer, isCorrect, 0);
        } else {
            skippedCount++;
        }
    });

    const correctRate = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    // 显示复习结果
    showReviewPracticeResult(totalQuestions, correctCount, wrongCount, skippedCount, correctRate, totalTime);

    // 更新仪表板
    updateDashboard();
    updateStatsPage();
}

// 错题复习模式的选项选择函数
function selectReviewOption(questionId, option, type) {
    if (!userAnswers[questionId]) {
        userAnswers[questionId] = {};
    }
    userAnswers[questionId].answer = option;

    // 重新渲染题目
    showReviewQuestion();
}

function selectReviewMultipleOption(questionId, option) {
    if (!userAnswers[questionId]) {
        userAnswers[questionId] = { answer: [] };
    }
    if (!Array.isArray(userAnswers[questionId].answer)) {
        userAnswers[questionId].answer = [];
    }

    const answers = userAnswers[questionId].answer;
    const index = answers.indexOf(option);
    if (index > -1) {
        answers.splice(index, 1);
    } else {
        answers.push(option);
    }

    // 重新渲染题目
    showReviewQuestion();
}

// 错题复习模式的提交答案
function submitReviewAnswer() {
    const currentQuestion = currentPracticeQuestions[currentQuestionIndex];
    const userAnswer = userAnswers[currentQuestion.id];

    if (!userAnswer || !userAnswer.answer ||
        (Array.isArray(userAnswer.answer) && userAnswer.answer.length === 0)) {
        showNotification('请选择答案', 'warning');
        return;
    }

    // 显示答案结果
    showReviewAnswerResult();
}

// 显示错题复习的答案结果
function showReviewAnswerResult() {
    const currentQuestion = currentPracticeQuestions[currentQuestionIndex];
    const userAnswer = userAnswers[currentQuestion.id];

    // 判断答案是否正确
    let isCorrect = false;
    if (currentQuestion.type === 'judge') {
        isCorrect = compareJudgeAnswers(userAnswer.answer, currentQuestion.answer);
    } else if (currentQuestion.type === 'single') {
        const correctLetter = extractOptionLetter(currentQuestion.answer);
        const userLetter = extractOptionLetter(userAnswer.answer);
        isCorrect = correctLetter === userLetter;
    } else if (currentQuestion.type === 'multiple') {
        const correctAnswers = Array.isArray(currentQuestion.answer) ? currentQuestion.answer : [currentQuestion.answer];
        const userAnswerArray = userAnswer.answer || [];

        const correctLetters = correctAnswers.map(ans => extractOptionLetter(ans)).sort();
        const userLetters = userAnswerArray.map(ans => extractOptionLetter(ans)).sort();

        isCorrect = correctLetters.length === userLetters.length &&
                   correctLetters.every((letter, index) => letter === userLetters[index]);
    } else if (currentQuestion.type === 'fill') {
        const userAnswers = Array.isArray(userAnswer.answer) ? userAnswer.answer : [userAnswer.answer];
        const correctAnswers = Array.isArray(currentQuestion.answer) ? currentQuestion.answer : [currentQuestion.answer];
        isCorrect = compareFillAnswers(userAnswers, correctAnswers);
    }

    // 在题目容器中显示结果
    const questionContainer = document.getElementById('reviewQuestionContainer');
    if (questionContainer) {
        questionContainer.innerHTML += `
            <div style="background: ${isCorrect ? 'var(--success-light)' : 'var(--error-light)'};
                        border: 1px solid ${isCorrect ? 'var(--success-color)' : 'var(--error-color)'};
                        border-radius: var(--radius-md);
                        padding: var(--spacing-lg);
                        margin-top: var(--spacing-lg);">
                <div style="display: flex; align-items: center; margin-bottom: var(--spacing-md);">
                    <i class="fas ${isCorrect ? 'fa-check-circle' : 'fa-times-circle'}"
                       style="color: ${isCorrect ? 'var(--success-color)' : 'var(--error-color)'};
                              font-size: 1.5rem; margin-right: var(--spacing-sm);"></i>
                    <h4 style="margin: 0; color: ${isCorrect ? 'var(--success-color)' : 'var(--error-color)'};">
                        ${isCorrect ? '回答正确！' : '回答错误！'}
                    </h4>
                </div>

                <div style="margin-bottom: var(--spacing-sm);">
                    <span style="font-weight: 600;">您的答案：</span>
                    <span>${formatAnswerDisplay(userAnswer.answer, currentQuestion.type)}</span>
                </div>
                <div style="margin-bottom: var(--spacing-sm);">
                    <span style="font-weight: 600;">正确答案：</span>
                    <span>${formatAnswerDisplay(currentQuestion.answer, currentQuestion.type)}</span>
                </div>
                ${currentQuestion.explanation ? `
                    <div style="color: var(--text-secondary); font-size: 0.9rem; line-height: 1.5;">
                        <strong>解析：</strong>${currentQuestion.explanation}
                    </div>
                ` : ''}

                <div style="text-align: center; margin-top: var(--spacing-lg);">
                    ${currentQuestionIndex < currentPracticeQuestions.length - 1 ?
                        '<button class="btn btn-primary" onclick="nextReviewQuestion()"><i class="fas fa-arrow-right"></i> 下一题</button>' :
                        '<button class="btn btn-success" onclick="finishReviewPractice()"><i class="fas fa-check"></i> 完成复习</button>'
                    }
                </div>
            </div>
        `;
    }
}

// 显示错题复习结果
function showReviewPracticeResult(total, correct, wrong, skipped, rate, time) {
    const questionContainer = document.getElementById('reviewQuestionContainer');
    const resultArea = document.getElementById('reviewResult');

    if (questionContainer) {
        questionContainer.style.display = 'none';
    }

    if (resultArea) {
        resultArea.style.display = 'block';
        resultArea.innerHTML = `
            <div class="score-circle">${rate}%</div>
            <h2 style="color: var(--primary-color); margin-bottom: var(--spacing-lg);">错题复习完成！</h2>

            <div class="stats-grid-single-row">
                <div class="stat-card">
                    <div class="stat-number">${total}</div>
                    <div class="stat-label">复习题数</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number" style="color: #28a745;">${correct}</div>
                    <div class="stat-label">正确数</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number" style="color: #dc3545;">${wrong}</div>
                    <div class="stat-label">错误数</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number" style="color: #ffc107;">${skipped}</div>
                    <div class="stat-label">跳过数</div>
                </div>
            </div>

            <div class="stats-grid-single-row">
                <div class="stat-card">
                    <div class="stat-number">${formatTime(time)}</div>
                    <div class="stat-label">用时</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${rate}%</div>
                    <div class="stat-label">正确率</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${total > 0 ? Math.round(((correct + wrong) / total) * 100) : 0}%</div>
                    <div class="stat-label">完成率</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${total > 0 ? (time / total / 1000).toFixed(1) : 0}s</div>
                    <div class="stat-label">平均用时</div>
                </div>
            </div>

            <div style="text-align: center;">
                <button class="btn btn-primary btn-large" onclick="startReview()" style="margin-right: var(--spacing-md);">
                    <i class="fas fa-redo"></i> 再次复习
                </button>
                <button class="btn btn-secondary btn-large" onclick="updateReviewPage()">
                    <i class="fas fa-list"></i> 返回错题列表
                </button>
            </div>
        `;
    }
}
