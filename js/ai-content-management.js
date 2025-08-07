// AI内容管理辅助模块 - 题目去重、自动分类、难度评估

class AIContentManager {
    constructor() {
        this.duplicateThreshold = 0.8; // 重复检测阈值
        this.batchSize = 10; // 批处理大小
        this.processingQueue = []; // 处理队列
    }

    // 增强导入功能 - 添加AI辅助处理
    async enhanceImportProcess(newQuestions) {
        if (!aiService.isAvailable) {
            console.log('AI服务不可用，跳过AI增强处理');
            return {
                questions: newQuestions,
                duplicates: [],
                classifications: [],
                difficulties: []
            };
        }

        showAIProcessing('AI正在分析导入的题目...');

        try {
            const results = await Promise.all([
                this.detectDuplicates(newQuestions),
                this.autoClassifyQuestions(newQuestions),
                this.assessDifficulties(newQuestions)
            ]);

            const [duplicates, classifications, difficulties] = results;

            // 应用AI分析结果
            const enhancedQuestions = this.applyAIEnhancements(newQuestions, {
                classifications,
                difficulties
            });

            return {
                questions: enhancedQuestions,
                duplicates: duplicates,
                classifications: classifications,
                difficulties: difficulties
            };

        } catch (error) {
            console.error('AI增强处理失败:', error);
            return {
                questions: newQuestions,
                duplicates: [],
                classifications: [],
                difficulties: []
            };
        } finally {
            hideAIProcessing();
        }
    }

    // 检测重复题目
    async detectDuplicates(newQuestions) {
        if (questions.length === 0) {
            console.log('题库为空，跳过重复检测');
            return [];
        }

        console.log('开始重复检测:', {
            newQuestionsCount: newQuestions.length,
            existingQuestionsCount: questions.length,
            threshold: this.duplicateThreshold
        });

        try {
            const duplicates = await aiService.detectDuplicateQuestions(newQuestions, questions);
            const filteredDuplicates = duplicates.filter(item => item.similarity >= this.duplicateThreshold);

            console.log('重复检测完成:', {
                totalDetected: duplicates.length,
                aboveThreshold: filteredDuplicates.length,
                threshold: this.duplicateThreshold
            });

            // 验证检测结果
            filteredDuplicates.forEach(dup => {
                const newQ = newQuestions.find(q => q.id === dup.newId);
                const existingQ = questions.find(q => q.id === dup.existingId);

                if (!newQ) {
                    console.error('新题目ID不存在:', dup.newId);
                }
                if (!existingQ) {
                    console.error('已存在题目ID不存在:', dup.existingId);
                }
            });

            return filteredDuplicates;
        } catch (error) {
            console.error('重复检测失败:', error);
            return [];
        }
    }

    // 自动分类题目
    async autoClassifyQuestions(questionsToClassify) {
        try {
            // 过滤出没有分类或分类为"未分类"的题目
            const unclassifiedQuestions = questionsToClassify.filter(q => 
                !q.category || q.category === '未分类' || q.category.trim() === ''
            );

            if (unclassifiedQuestions.length === 0) return [];

            const classifications = await aiService.autoClassifyQuestions(unclassifiedQuestions);
            return classifications;
        } catch (error) {
            console.error('自动分类失败:', error);
            return [];
        }
    }

    // 评估题目难度
    async assessDifficulties(questionsToAssess) {
        try {
            // 过滤出没有难度设置的题目
            const unassessedQuestions = questionsToAssess.filter(q => 
                !q.difficulty || q.difficulty === ''
            );

            if (unassessedQuestions.length === 0) return [];

            const difficulties = await aiService.assessDifficulty(unassessedQuestions);
            return difficulties;
        } catch (error) {
            console.error('难度评估失败:', error);
            return [];
        }
    }

    // 应用AI增强结果
    applyAIEnhancements(questions, enhancements) {
        const { classifications, difficulties } = enhancements;

        return questions.map(question => {
            const enhanced = { ...question };

            // 应用分类建议
            const classification = classifications.find(c => c.id === question.id);
            if (classification && classification.confidence > 0.7) {
                enhanced.category = classification.category;
                enhanced.aiClassified = true;
            }

            // 应用难度评估
            const difficulty = difficulties.find(d => d.id === question.id);
            if (difficulty && difficulty.confidence > 0.7) {
                enhanced.difficulty = difficulty.difficulty;
                enhanced.aiAssessed = true;
            }

            return enhanced;
        });
    }

    // 显示导入分析结果
    showImportAnalysisResults(results) {
        const { questions, duplicates, classifications, difficulties } = results;

        let analysisHtml = '<div class="ai-import-analysis">';

        // 重复检测结果
        if (duplicates.length > 0) {
            analysisHtml += `
                <div class="analysis-section">
                    <h4 style="color: var(--warning-color); margin-bottom: var(--spacing-md);">
                        <i class="fas fa-exclamation-triangle"></i> 发现 ${duplicates.length} 个可能重复的题目
                    </h4>
                    <div class="duplicate-list">
                        ${duplicates.map(dup => {
                            // 在现有题库中查找
                            const existingQ = questions.find(q => q.id === dup.existingId);
                            // 在新导入的题目中查找
                            const newQ = this.pendingQuestions ?
                                this.pendingQuestions.find(q => q.id === dup.newId) :
                                questions.find(q => q.id === dup.newId);

                            console.log('重复检测详情:', {
                                dupInfo: dup,
                                existingQ: existingQ,
                                newQ: newQ,
                                pendingCount: this.pendingQuestions ? this.pendingQuestions.length : 0
                            });

                            return `
                                <div class="duplicate-item" style="margin-bottom: var(--spacing-md); padding: var(--spacing-md); border: 1px solid var(--warning-color); border-radius: var(--radius-md); background: rgba(237, 137, 54, 0.1);">
                                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--spacing-sm);">
                                        <span style="font-weight: 600; color: var(--warning-color);">⚠️ 相似度: ${Math.round(dup.similarity * 100)}%</span>
                                        <div>
                                            <button class="btn btn-sm btn-secondary" onclick="aiContentManager.keepBoth('${dup.newId}', '${dup.existingId}')">保留两个</button>
                                            <button class="btn btn-sm btn-warning" onclick="aiContentManager.skipDuplicate('${dup.newId}')">跳过新题目</button>
                                        </div>
                                    </div>
                                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--spacing-md);">
                                        <div style="background: rgba(72, 187, 120, 0.1); padding: var(--spacing-sm); border-radius: var(--radius-sm);">
                                            <h6 style="color: var(--success-color); margin-bottom: var(--spacing-xs);">📚 已存在题目:</h6>
                                            <p style="font-size: 0.9rem; font-weight: 500; margin-bottom: var(--spacing-xs);">
                                                ${existingQ ? existingQ.title : `ID: ${dup.existingId} (未找到)`}
                                            </p>
                                            ${existingQ ? `
                                                <p style="font-size: 0.8rem; color: var(--text-muted); margin: 0;">
                                                    ${existingQ.content ? existingQ.content.substring(0, 100) + '...' : '无内容'}
                                                </p>
                                            ` : ''}
                                        </div>
                                        <div style="background: rgba(59, 130, 246, 0.1); padding: var(--spacing-sm); border-radius: var(--radius-sm);">
                                            <h6 style="color: var(--primary-color); margin-bottom: var(--spacing-xs);">🆕 新导入题目:</h6>
                                            <p style="font-size: 0.9rem; font-weight: 500; margin-bottom: var(--spacing-xs);">
                                                ${newQ ? newQ.title : `ID: ${dup.newId} (未找到)`}
                                            </p>
                                            ${newQ ? `
                                                <p style="font-size: 0.8rem; color: var(--text-muted); margin: 0;">
                                                    ${newQ.content ? newQ.content.substring(0, 100) + '...' : '无内容'}
                                                </p>
                                            ` : ''}
                                        </div>
                                    </div>
                                    ${dup.reason ? `
                                        <div style="margin-top: var(--spacing-sm); padding: var(--spacing-sm); background: rgba(255, 255, 255, 0.8); border-radius: var(--radius-sm);">
                                            <small style="color: var(--text-muted);">
                                                <strong>相似原因:</strong> ${dup.reason}
                                            </small>
                                        </div>
                                    ` : ''}
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        }

        // 自动分类结果
        if (classifications.length > 0) {
            const successfulClassifications = classifications.filter(c => c.confidence > 0.7);
            if (successfulClassifications.length > 0) {
                analysisHtml += `
                    <div class="analysis-section">
                        <h4 style="color: var(--success-color); margin-bottom: var(--spacing-md);">
                            <i class="fas fa-tags"></i> 自动分类了 ${successfulClassifications.length} 道题目
                        </h4>
                        <div style="display: flex; flex-wrap: wrap; gap: var(--spacing-sm);">
                            ${successfulClassifications.map(c => `
                                <span class="ai-suggestion">
                                    <i class="fas fa-tag"></i> ${c.category}
                                </span>
                            `).join('')}
                        </div>
                    </div>
                `;
            }
        }

        // 难度评估结果
        if (difficulties.length > 0) {
            const successfulAssessments = difficulties.filter(d => d.confidence > 0.7);
            if (successfulAssessments.length > 0) {
                const difficultyStats = successfulAssessments.reduce((acc, d) => {
                    acc[d.difficulty] = (acc[d.difficulty] || 0) + 1;
                    return acc;
                }, {});

                analysisHtml += `
                    <div class="analysis-section">
                        <h4 style="color: var(--primary-color); margin-bottom: var(--spacing-md);">
                            <i class="fas fa-chart-bar"></i> 难度评估了 ${successfulAssessments.length} 道题目
                        </h4>
                        <div style="display: flex; gap: var(--spacing-md);">
                            ${Object.entries(difficultyStats).map(([difficulty, count]) => `
                                <span class="tag ${getDifficultyClass(difficulty)}">
                                    ${getDifficultyName(difficulty)}: ${count}题
                                </span>
                            `).join('')}
                        </div>
                    </div>
                `;
            }
        }

        analysisHtml += '</div>';

        // 显示分析结果模态框
        const modal = createAIModal('AI导入分析结果', analysisHtml);
        
        // 添加确认按钮
        const modalContent = modal.querySelector('.ai-modal-content');
        modalContent.innerHTML += `
            <div style="text-align: center; margin-top: var(--spacing-lg); padding-top: var(--spacing-lg); border-top: 1px solid var(--border-color);">
                <button class="btn btn-primary btn-large" onclick="aiContentManager.confirmImport(); closeAIModal();">
                    <i class="fas fa-check"></i> 确认导入
                </button>
                <button class="btn btn-secondary" onclick="closeAIModal();" style="margin-left: var(--spacing-md);">
                    <i class="fas fa-times"></i> 取消
                </button>
            </div>
        `;
    }

    // 保留重复题目
    keepBoth(newId, existingId) {
        // 从重复列表中移除
        const duplicateItem = document.querySelector(`[onclick*="${newId}"]`).closest('.duplicate-item');
        if (duplicateItem) {
            duplicateItem.style.display = 'none';
        }
        showNotification('已标记保留两个题目', 'info');
    }

    // 跳过重复题目
    skipDuplicate(newId) {
        // 从导入列表中移除该题目
        const index = this.pendingQuestions.findIndex(q => q.id === newId);
        if (index > -1) {
            this.pendingQuestions.splice(index, 1);
        }
        
        const duplicateItem = document.querySelector(`[onclick*="${newId}"]`).closest('.duplicate-item');
        if (duplicateItem) {
            duplicateItem.style.display = 'none';
        }
        showNotification('已跳过重复题目', 'success');
    }

    // 确认导入
    confirmImport() {
        if (this.pendingQuestions && this.pendingQuestions.length > 0) {
            addQuestions(this.pendingQuestions);
            this.pendingQuestions = null;
            showNotification('题目导入完成', 'success');
        }
    }

    // 批量处理现有题目
    async batchProcessExistingQuestions() {
        if (!aiService.isAvailable) {
            showNotification('AI服务不可用', 'warning');
            return;
        }

        const unprocessedQuestions = questions.filter(q => 
            !q.aiClassified || !q.aiAssessed
        );

        if (unprocessedQuestions.length === 0) {
            showNotification('所有题目已经过AI处理', 'info');
            return;
        }

        const confirmed = await customModal.confirm({
            title: 'AI批量处理',
            message: `发现 ${unprocessedQuestions.length} 道题目需要AI处理，是否继续？`,
            type: 'info',
            confirmText: '开始处理',
            cancelText: '取消'
        });

        if (!confirmed) return;

        await this.processBatchWithProgress(unprocessedQuestions);
    }

    // 带进度的批量处理
    async processBatchWithProgress(questionsToProcess) {
        const total = questionsToProcess.length;
        let processed = 0;

        // 显示进度模态框
        const progressModal = createAIModal('AI批量处理进度', `
            <div class="batch-progress">
                <div style="text-align: center; margin-bottom: var(--spacing-lg);">
                    <h4>正在处理题目...</h4>
                    <p>进度: <span id="progressText">0/${total}</span></p>
                </div>
                <div class="ai-progress">
                    <div class="ai-progress-bar" id="progressBar" style="width: 0%"></div>
                </div>
                <div id="progressDetails" style="margin-top: var(--spacing-md); font-size: 0.9rem; color: var(--text-secondary);">
                    准备开始处理...
                </div>
            </div>
        `);

        try {
            for (let i = 0; i < questionsToProcess.length; i += this.batchSize) {
                const batch = questionsToProcess.slice(i, i + this.batchSize);
                
                // 更新进度显示
                document.getElementById('progressDetails').textContent = 
                    `正在处理第 ${i + 1}-${Math.min(i + this.batchSize, total)} 题...`;

                // 处理当前批次
                const [classifications, difficulties] = await Promise.all([
                    this.autoClassifyQuestions(batch),
                    this.assessDifficulties(batch)
                ]);

                // 应用结果到题目
                batch.forEach(question => {
                    const classification = classifications.find(c => c.id === question.id);
                    if (classification && classification.confidence > 0.7) {
                        question.category = classification.category;
                        question.aiClassified = true;
                    }

                    const difficulty = difficulties.find(d => d.id === question.id);
                    if (difficulty && difficulty.confidence > 0.7) {
                        question.difficulty = difficulty.difficulty;
                        question.aiAssessed = true;
                    }
                });

                processed += batch.length;
                const progress = (processed / total) * 100;

                // 更新进度条
                document.getElementById('progressBar').style.width = `${progress}%`;
                document.getElementById('progressText').textContent = `${processed}/${total}`;

                // 添加延迟避免API限制
                await new Promise(resolve => setTimeout(resolve, 1000));
            }

            // 保存更新后的数据
            saveData();
            refreshAllPages();

            // 显示完成信息
            document.getElementById('progressDetails').innerHTML = `
                <div style="color: var(--success-color); font-weight: 600;">
                    <i class="fas fa-check-circle"></i> 处理完成！
                </div>
            `;

            setTimeout(() => {
                closeAIModal();
                showNotification(`成功处理 ${processed} 道题目`, 'success');
            }, 2000);

        } catch (error) {
            console.error('批量处理失败:', error);
            document.getElementById('progressDetails').innerHTML = `
                <div style="color: var(--error-color); font-weight: 600;">
                    <i class="fas fa-exclamation-triangle"></i> 处理失败: ${error.message}
                </div>
            `;
        }
    }

    // 存储待导入的题目
    setPendingQuestions(questions) {
        this.pendingQuestions = questions;
    }
}

// 创建全局AI内容管理器实例
const aiContentManager = new AIContentManager();

// 导出到全局
window.aiContentManager = aiContentManager;
