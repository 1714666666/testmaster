// AI功能集成模块 - 将AI服务集成到现有功能中

// AI功能状态管理
let aiFeatures = {
    similarQuestions: new Map(), // 缓存相似题目推荐
    knowledgePoints: new Map(),  // 缓存知识点提取结果
    learningPath: null,          // 学习路径建议
    isProcessing: false          // 处理状态标记
};

// 初始化AI功能
function initializeAIFeatures() {
    // 添加AI状态显示到页面
    addAIStatusToHeader();
    
    // 为现有功能添加AI增强
    enhanceExistingFeatures();
    
    // 添加AI功能按钮
    addAIFeatureButtons();
}

// 在页面头部添加AI状态显示
function addAIStatusToHeader() {
    const headerContent = document.querySelector('.header-content');
    if (headerContent) {
        const aiStatusDiv = document.createElement('div');
        aiStatusDiv.id = 'aiStatus';
        aiStatusDiv.style.marginLeft = 'auto';
        headerContent.appendChild(aiStatusDiv);
    }
}

// 增强现有功能
function enhanceExistingFeatures() {
    // 增强题目浏览页面
    enhanceBrowsePage();
    
    // 增强练习结果页面
    enhancePracticeResults();
    
    // 增强导入功能
    enhanceImportFeature();
    
    // 增强统计页面
    enhanceStatsPage();
}

// 增强题目浏览页面
function enhanceBrowsePage() {
    // 重写原有的题目卡片渲染函数，添加AI功能按钮
    const originalRenderQuestionsList = window.renderQuestionsList;
    window.renderQuestionsList = function(questionList) {
        if (questionList.length === 0) {
            return originalRenderQuestionsList(questionList);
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
                        <div class="question-actions">
                            <button class="btn btn-primary" onclick="showQuestionInBrowse('${question.id}')">
                                <i class="fas fa-play"></i> 练习此题
                            </button>
                            <button class="btn btn-secondary ai-btn" onclick="showSimilarQuestions('${question.id}')" title="AI推荐相似题目">
                                <i class="fas fa-robot"></i>
                            </button>
                        </div>
                    </div>
                    <h3 class="question-title">${question.title}</h3>
                    <p class="question-content">${question.content}</p>
                    
                    <!-- AI知识点显示区域 -->
                    <div id="knowledgePoints-${question.id}" class="knowledge-points" style="display: none;">
                        <!-- 知识点将通过AI动态加载 -->
                    </div>
                    
                    <div class="options question-details" style="display: none;">
                        ${question.options ? question.options.map(option => `
                            <div class="option">
                                <span>${option}</span>
                            </div>
                        `).join('') : ''}
                    </div>
                    
                    <!-- AI功能区域 -->
                    <div class="ai-features" style="margin-top: var(--spacing-md); padding-top: var(--spacing-md); border-top: 1px solid var(--border-color);">
                        <button class="btn btn-sm btn-secondary" onclick="extractKnowledgePoints('${question.id}')">
                            <i class="fas fa-lightbulb"></i> 提取知识点
                        </button>
                        <button class="btn btn-sm btn-secondary" onclick="showSimilarQuestions('${question.id}')">
                            <i class="fas fa-search"></i> 相似题目
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    };
}

// 显示相似题目推荐
async function showSimilarQuestions(questionId) {
    const question = questions.find(q => q.id === questionId);
    if (!question) return;

    // 检查缓存
    if (aiFeatures.similarQuestions.has(questionId)) {
        displaySimilarQuestions(questionId, aiFeatures.similarQuestions.get(questionId));
        return;
    }

    // 显示加载状态
    showAIProcessing('正在分析相似题目...');

    try {
        const otherQuestions = questions.filter(q => q.id !== questionId);
        const similarQuestions = await aiService.findSimilarQuestions(question, otherQuestions, 5);
        
        // 缓存结果
        aiFeatures.similarQuestions.set(questionId, similarQuestions);
        
        displaySimilarQuestions(questionId, similarQuestions);
    } catch (error) {
        showNotification('AI分析失败，请检查AI服务连接', 'error');
    } finally {
        hideAIProcessing();
    }
}

// 显示相似题目结果
function displaySimilarQuestions(questionId, similarQuestions) {
    if (similarQuestions.length === 0) {
        showNotification('未找到相似题目', 'info');
        return;
    }

    const modal = createAIModal('相似题目推荐', `
        <div class="similar-questions-list">
            ${similarQuestions.map(item => {
                const question = questions.find(q => q.id === item.id);
                if (!question) return '';
                
                return `
                    <div class="similar-question-item" style="margin-bottom: var(--spacing-md); padding: var(--spacing-md); border: 1px solid var(--border-color); border-radius: var(--radius-md);">
                        <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: var(--spacing-sm);">
                            <h4 style="margin: 0; color: var(--primary-color);">${question.title}</h4>
                            <span class="similarity-score" style="background: var(--success-color); color: white; padding: var(--spacing-xs); border-radius: var(--radius-sm); font-size: 0.8rem;">
                                ${Math.round(item.similarity * 100)}% 相似
                            </span>
                        </div>
                        <p style="color: var(--text-secondary); margin-bottom: var(--spacing-sm);">${question.content}</p>
                        <div style="display: flex; gap: var(--spacing-sm); align-items: center;">
                            <span class="tag">${question.category}</span>
                            <span class="tag ${getDifficultyClass(question.difficulty)}">${getDifficultyName(question.difficulty)}</span>
                            <button class="btn btn-sm btn-primary" onclick="practiceQuestion('${question.id}'); closeAIModal();">
                                <i class="fas fa-play"></i> 练习
                            </button>
                        </div>
                        ${item.reason ? `<p style="font-size: 0.85rem; color: var(--text-muted); margin-top: var(--spacing-xs);"><strong>相似原因：</strong>${item.reason}</p>` : ''}
                    </div>
                `;
            }).join('')}
        </div>
    `);
}

// 提取知识点
async function extractKnowledgePoints(questionId) {
    const question = questions.find(q => q.id === questionId);
    if (!question) return;

    // 检查缓存
    if (aiFeatures.knowledgePoints.has(questionId)) {
        displayKnowledgePoints(questionId, aiFeatures.knowledgePoints.get(questionId));
        return;
    }

    showAIProcessing('正在提取知识点...');

    try {
        const knowledgePoints = await aiService.extractKnowledgePoints(question);
        
        // 缓存结果
        aiFeatures.knowledgePoints.set(questionId, knowledgePoints);
        
        displayKnowledgePoints(questionId, knowledgePoints);
    } catch (error) {
        showNotification('知识点提取失败', 'error');
    } finally {
        hideAIProcessing();
    }
}

// 显示知识点
function displayKnowledgePoints(questionId, knowledgePoints) {
    const container = document.getElementById(`knowledgePoints-${questionId}`);
    if (!container) return;

    if (knowledgePoints.length === 0) {
        container.innerHTML = '<p style="color: var(--text-muted);">未提取到知识点</p>';
    } else {
        container.innerHTML = `
            <div style="margin-top: var(--spacing-sm);">
                <h5 style="color: var(--primary-color); margin-bottom: var(--spacing-sm);">
                    <i class="fas fa-lightbulb"></i> 涉及知识点：
                </h5>
                <div style="display: flex; flex-wrap: wrap; gap: var(--spacing-xs);">
                    ${knowledgePoints.map(point => `
                        <span class="knowledge-point-tag" style="background: var(--primary-light); color: white; padding: var(--spacing-xs) var(--spacing-sm); border-radius: var(--radius-sm); font-size: 0.8rem;">
                            ${point}
                        </span>
                    `).join('')}
                </div>
            </div>
        `;
    }
    
    container.style.display = 'block';
}

// 生成学习路径建议
async function generateLearningPath() {
    showAIProcessing('正在分析学习数据，生成个性化建议...');

    try {
        const stats = getStatistics();
        const categoryStats = getCategoryStatistics();
        
        const learningPath = await aiService.generateLearningPath(stats, categoryStats);
        aiFeatures.learningPath = learningPath;
        
        displayLearningPath(learningPath);
    } catch (error) {
        showNotification('学习路径生成失败', 'error');
    } finally {
        hideAIProcessing();
    }
}

// 显示学习路径建议
function displayLearningPath(learningPath) {
    if (!learningPath) return;

    const modal = createAIModal('AI学习路径建议', `
        <div class="learning-path-content">
            <div style="margin-bottom: var(--spacing-lg);">
                <h4 style="color: var(--primary-color); margin-bottom: var(--spacing-md);">
                    <i class="fas fa-route"></i> 推荐学习顺序
                </h4>
                ${learningPath.recommendations ? learningPath.recommendations.map(rec => `
                    <div class="recommendation-item" style="margin-bottom: var(--spacing-md); padding: var(--spacing-md); border-left: 4px solid ${getPriorityColor(rec.priority)}; background: var(--secondary-color);">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--spacing-sm);">
                            <h5 style="margin: 0;">${rec.category}</h5>
                            <span class="priority-badge" style="background: ${getPriorityColor(rec.priority)}; color: white; padding: var(--spacing-xs); border-radius: var(--radius-sm); font-size: 0.8rem;">
                                ${getPriorityText(rec.priority)}
                            </span>
                        </div>
                        <p style="color: var(--text-secondary); margin: 0;">${rec.reason}</p>
                    </div>
                `).join('') : ''}
            </div>
            
            ${learningPath.studyPlan ? `
                <div style="margin-bottom: var(--spacing-lg);">
                    <h4 style="color: var(--primary-color); margin-bottom: var(--spacing-md);">
                        <i class="fas fa-calendar-alt"></i> 学习计划建议
                    </h4>
                    <div style="background: var(--secondary-color); padding: var(--spacing-md); border-radius: var(--radius-md);">
                        <p>${learningPath.studyPlan}</p>
                    </div>
                </div>
            ` : ''}
            
            ${learningPath.focusAreas ? `
                <div>
                    <h4 style="color: var(--primary-color); margin-bottom: var(--spacing-md);">
                        <i class="fas fa-bullseye"></i> 重点关注领域
                    </h4>
                    <div style="display: flex; flex-wrap: wrap; gap: var(--spacing-sm);">
                        ${learningPath.focusAreas.map(area => `
                            <span style="background: var(--warning-color); color: white; padding: var(--spacing-sm); border-radius: var(--radius-md); font-weight: 500;">
                                ${area}
                            </span>
                        `).join('')}
                    </div>
                </div>
            ` : ''}
        </div>
    `);
}

// 获取优先级颜色
function getPriorityColor(priority) {
    switch (priority) {
        case 'high': return 'var(--error-color)';
        case 'medium': return 'var(--warning-color)';
        case 'low': return 'var(--success-color)';
        default: return 'var(--primary-color)';
    }
}

// 获取优先级文本
function getPriorityText(priority) {
    switch (priority) {
        case 'high': return '高优先级';
        case 'medium': return '中优先级';
        case 'low': return '低优先级';
        default: return '普通';
    }
}

// 创建AI模态框
function createAIModal(title, content) {
    const modal = document.createElement('div');
    modal.className = 'ai-modal-overlay';
    modal.innerHTML = `
        <div class="ai-modal">
            <div class="ai-modal-header">
                <h3><i class="fas fa-robot"></i> ${title}</h3>
                <button class="ai-modal-close" onclick="closeAIModal()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="ai-modal-content">
                ${content}
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    return modal;
}

// 关闭AI模态框
function closeAIModal() {
    const modal = document.querySelector('.ai-modal-overlay');
    if (modal) {
        modal.remove();
    }
}

// 显示AI处理状态
function showAIProcessing(message) {
    aiFeatures.isProcessing = true;
    
    const processingDiv = document.createElement('div');
    processingDiv.id = 'aiProcessing';
    processingDiv.className = 'ai-processing';
    processingDiv.innerHTML = `
        <div class="ai-processing-content">
            <i class="fas fa-robot fa-spin"></i>
            <span>${message}</span>
        </div>
    `;
    
    document.body.appendChild(processingDiv);
}

// 隐藏AI处理状态
function hideAIProcessing() {
    aiFeatures.isProcessing = false;
    
    const processingDiv = document.getElementById('aiProcessing');
    if (processingDiv) {
        processingDiv.remove();
    }
}

// 添加AI功能按钮到各个页面
function addAIFeatureButtons() {
    // 在统计页面添加学习路径建议按钮
    // 这将在updateStatsPage函数中集成
}

// 初始化AI功能（在app.js的initializeApp中调用）
document.addEventListener('DOMContentLoaded', function() {
    // 延迟初始化AI功能，确保其他模块已加载
    setTimeout(() => {
        initializeAIFeatures();
    }, 1000);
});
