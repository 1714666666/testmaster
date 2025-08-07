// AI服务模块 - 集成Ollama本地AI功能
// 使用qwen2:1.5b-instruct模型提供智能辅助功能

class AIService {
    constructor() {
        this.baseUrl = 'http://localhost:11434'; // Ollama默认端口
        this.model = 'qwen2:1.5b-instruct';
        this.isAvailable = false;
        this.initializeService();
    }

    // 初始化AI服务
    async initializeService() {
        try {
            await this.checkConnection();
            this.isAvailable = true;
            console.log('AI服务已连接');
            this.showAIStatus(true);
        } catch (error) {
            console.warn('AI服务连接失败:', error);
            this.isAvailable = false;
            this.showAIStatus(false);
        }
    }

    // 检查Ollama连接
    async checkConnection() {
        const response = await fetch(`${this.baseUrl}/api/tags`);
        if (!response.ok) {
            throw new Error('Ollama服务不可用');
        }
        return true;
    }

    // 显示AI服务状态
    showAIStatus(isConnected) {
        const statusElement = document.getElementById('aiStatus');
        if (statusElement) {
            statusElement.innerHTML = `
                <div class="ai-status ${isConnected ? 'connected' : 'disconnected'}">
                    <i class="fas ${isConnected ? 'fa-robot' : 'fa-exclamation-triangle'}"></i>
                    <span>AI助手 ${isConnected ? '已连接' : '未连接'}</span>
                </div>
            `;
        }
    }

    // 调用Ollama API
    async callOllama(prompt, systemPrompt = '') {
        if (!this.isAvailable) {
            throw new Error('AI服务不可用');
        }

        const requestBody = {
            model: this.model,
            prompt: prompt,
            system: systemPrompt,
            stream: false,
            options: {
                temperature: 0.3,
                top_p: 0.9,
                max_tokens: 1000
            }
        };

        try {
            const response = await fetch(`${this.baseUrl}/api/generate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                throw new Error(`API调用失败: ${response.status}`);
            }

            const data = await response.json();
            return data.response;
        } catch (error) {
            console.error('AI调用失败:', error);
            throw error;
        }
    }

    // 1. 相似题目推荐
    async findSimilarQuestions(targetQuestion, allQuestions, limit = 5) {
        if (!this.isAvailable) return [];

        try {
            const systemPrompt = `你是一个专业的软件测试题目分析专家。请分析题目的技术内容、知识点和难度，找出最相似的题目。
返回格式必须是JSON数组，包含题目ID和相似度分数(0-1)：
[{"id": "题目ID", "similarity": 0.85, "reason": "相似原因"}]`;

            const prompt = `
目标题目：
标题：${targetQuestion.title}
内容：${targetQuestion.content}
分类：${targetQuestion.category}
难度：${targetQuestion.difficulty}

候选题目列表：
${allQuestions.map(q => `ID: ${q.id}, 标题: ${q.title}, 内容: ${q.content}, 分类: ${q.category}`).join('\n')}

请找出与目标题目最相似的${limit}道题目，按相似度排序。`;

            const response = await this.callOllama(prompt, systemPrompt);
            return this.parseJSONResponse(response);
        } catch (error) {
            console.error('相似题目推荐失败:', error);
            return [];
        }
    }

    // 2. 知识点归纳
    async extractKnowledgePoints(question) {
        if (!this.isAvailable) return [];

        try {
            const systemPrompt = `你是软件测试专家。请分析题目内容，提取其中涉及的技术知识点。
返回格式必须是JSON数组：["知识点1", "知识点2", "知识点3"]`;

            const prompt = `
请分析以下软件测试题目，提取其中的核心技术知识点：

题目标题：${question.title}
题目内容：${question.content}
题目分类：${question.category || '未分类'}

请提取3-5个核心技术知识点，要求：
1. 准确反映题目的技术内容
2. 使用标准的技术术语
3. 按重要性排序`;

            const response = await this.callOllama(prompt, systemPrompt);
            return this.parseJSONResponse(response);
        } catch (error) {
            console.error('知识点提取失败:', error);
            return [];
        }
    }

    // 3. 学习路径建议
    async generateLearningPath(userStats, categories) {
        if (!this.isAvailable) return null;

        try {
            const systemPrompt = `你是学习规划专家。根据用户的答题统计数据，制定个性化的学习路径建议。
返回格式必须是JSON对象：
{
  "recommendations": [
    {"category": "分类名", "priority": "high|medium|low", "reason": "推荐原因"}
  ],
  "studyPlan": "学习计划建议",
  "focusAreas": ["重点领域1", "重点领域2"]
}`;

            const prompt = `
用户学习统计数据：
总题目数：${userStats.totalQuestions}
已答题数：${userStats.answeredQuestions}
正确率：${userStats.correctRate}%
错题数：${userStats.wrongQuestions}

各分类统计：
${Object.entries(categories).map(([cat, stats]) => 
    `${cat}: 总数${stats.total}, 已答${stats.answered}, 正确率${stats.correctRate}%`
).join('\n')}

请基于以上数据制定学习路径建议。`;

            const response = await this.callOllama(prompt, systemPrompt);
            return this.parseJSONResponse(response);
        } catch (error) {
            console.error('学习路径生成失败:', error);
            return null;
        }
    }

    // 4. 题目去重检测
    async detectDuplicateQuestions(newQuestions, existingQuestions) {
        if (!this.isAvailable) return [];

        try {
            const systemPrompt = `你是题目去重检测专家。请分析题目内容的语义相似度，识别重复或高度相似的题目。

重要要求：
1. 仔细比较每道新题目与已存在题目的相似度
2. 相似度0.8以上视为重复
3. 必须返回准确的题目ID
4. 提供相似的具体原因

返回格式必须是JSON数组：
[{"newId": "新题目的准确ID", "existingId": "已存在题目的准确ID", "similarity": 0.95, "isDuplicate": true, "reason": "相似原因说明"}]`;

            // 分批处理，避免prompt过长
            const batchSize = 5;
            const allDuplicates = [];

            for (let i = 0; i < newQuestions.length; i += batchSize) {
                const newBatch = newQuestions.slice(i, i + batchSize);

                const prompt = `
请检测以下新导入题目是否与已存在题目重复：

新导入题目：
${newBatch.map(q => `ID: ${q.id}
标题: ${q.title}
内容: ${q.content}
类型: ${q.type}
---`).join('\n')}

已存在题目：
${existingQuestions.slice(0, 30).map(q => `ID: ${q.id}
标题: ${q.title}
内容: ${q.content}
类型: ${q.type}
---`).join('\n')}

请仔细比较内容相似度，相似度0.8以上的视为重复。
返回JSON数组格式，包含newId、existingId、similarity、reason字段。`;

                const response = await this.callOllama(prompt, systemPrompt);
                const batchDuplicates = this.parseJSONResponse(response);

                // 验证返回的ID是否存在
                const validDuplicates = batchDuplicates.filter(dup => {
                    const newExists = newBatch.some(q => q.id === dup.newId);
                    const existingExists = existingQuestions.some(q => q.id === dup.existingId);

                    if (!newExists || !existingExists) {
                        console.warn('检测到无效的重复项ID:', dup);
                        return false;
                    }
                    return true;
                });

                allDuplicates.push(...validDuplicates);

                // 添加延迟
                if (i + batchSize < newQuestions.length) {
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }
            }

            console.log('去重检测结果:', allDuplicates);
            return allDuplicates;

        } catch (error) {
            console.error('去重检测失败:', error);
            return [];
        }
    }

    // 5. 分类自动标记
    async autoClassifyQuestions(questions) {
        if (!this.isAvailable) return questions;

        try {
            const systemPrompt = `你是软件测试分类专家。请为题目自动分配合适的分类。
常见分类：功能测试、性能测试、安全测试、自动化测试、测试理论、测试工具、API测试、移动测试、Web测试、数据库测试
返回格式必须是JSON数组：
[{"id": "题目ID", "category": "推荐分类", "confidence": 0.9}]`;

            const prompt = `
请为以下题目推荐合适的分类：

${questions.map(q => `ID: ${q.id}, 标题: ${q.title}, 内容: ${q.content}`).join('\n')}

请基于题目内容推荐最合适的分类。`;

            const response = await this.callOllama(prompt, systemPrompt);
            return this.parseJSONResponse(response);
        } catch (error) {
            console.error('自动分类失败:', error);
            return [];
        }
    }

    // 6. 难度评估
    async assessDifficulty(questions) {
        if (!this.isAvailable) return questions;

        try {
            const systemPrompt = `你是题目难度评估专家。请根据题目内容的复杂度、技术深度、概念抽象程度评估难度。
难度等级：easy(简单)、medium(中等)、hard(困难)
返回格式必须是JSON数组：
[{"id": "题目ID", "difficulty": "medium", "confidence": 0.8, "reason": "评估理由"}]`;

            const prompt = `
请评估以下题目的难度等级：

${questions.map(q => `ID: ${q.id}, 标题: ${q.title}, 内容: ${q.content}`).join('\n')}

评估标准：
- easy: 基础概念、简单操作
- medium: 需要一定经验、综合应用
- hard: 复杂场景、深度理解、高级技能`;

            const response = await this.callOllama(prompt, systemPrompt);
            return this.parseJSONResponse(response);
        } catch (error) {
            console.error('难度评估失败:', error);
            return [];
        }
    }

    // 解析JSON响应
    parseJSONResponse(response) {
        try {
            // 尝试提取JSON部分
            const jsonMatch = response.match(/\[[\s\S]*\]|\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
            return [];
        } catch (error) {
            console.error('JSON解析失败:', error);
            return [];
        }
    }

    // 7. 题目详细解析（新增功能）
    async generateDetailedExplanation(question, userAnswer, isCorrect) {
        if (!this.isAvailable) {
            throw new Error('AI服务不可用');
        }

        try {
            const systemPrompt = `你是一位经验丰富的软件测试专家和培训师，擅长用通俗易懂的方式解释复杂的技术概念。
请为软件测试面试题提供详细的解析，帮助初学者深入理解。

解析要求：
1. 用大白话解释，让小白都能理解
2. 提供具体的实际工作场景和例子
3. 包含相关的技术背景知识
4. 给出实用的记忆技巧或理解方法
5. 如果用户答错了，要温和地指出错误原因

返回格式必须是JSON对象：
{
  "summary": "一句话总结这道题的核心知识点",
  "detailedExplanation": "详细解释，用通俗易懂的语言",
  "realWorldExample": "实际工作中的具体例子或场景",
  "keyPoints": ["要点1", "要点2", "要点3"],
  "memoryTips": "记忆技巧或理解方法",
  "commonMistakes": "常见错误和避免方法",
  "relatedConcepts": ["相关概念1", "相关概念2"],
  "practicalAdvice": "实际工作中的应用建议"
}`;

            const prompt = `
请为以下软件测试面试题提供详细解析：

题目信息：
标题：${question.title}
内容：${question.content}
题目类型：${this.getQuestionTypeText(question.type)}
${question.options ? `选项：\n${question.options.join('\n')}` : ''}
正确答案：${question.answer}
${question.explanation ? `现有解析：${question.explanation}` : ''}

用户答题情况：
用户答案：${userAnswer}
答题结果：${isCorrect ? '正确' : '错误'}

请提供深入浅出的详细解析，特别注意：
1. 如果用户答错了，要解释为什么这个答案是错误的
2. 用生活中的比喻来解释技术概念
3. 提供实际工作中会遇到的具体场景
4. 给出容易记忆的方法或口诀`;

            const response = await this.callOllama(prompt, systemPrompt);
            return this.parseJSONResponse(response);
        } catch (error) {
            console.error('详细解析生成失败:', error);
            throw error;
        }
    }

    // 获取题目类型文本
    getQuestionTypeText(type) {
        const typeMap = {
            'single': '单选题',
            'multiple': '多选题',
            'judge': '判断题',
            'fill': '填空题'
        };
        return typeMap[type] || type;
    }

    // 批量处理题目（避免API调用过于频繁）
    async batchProcess(items, processor, batchSize = 5) {
        const results = [];
        for (let i = 0; i < items.length; i += batchSize) {
            const batch = items.slice(i, i + batchSize);
            try {
                const batchResult = await processor(batch);
                results.push(...batchResult);
                // 添加延迟避免API限制
                await new Promise(resolve => setTimeout(resolve, 1000));
            } catch (error) {
                console.error(`批处理失败 (batch ${i}-${i + batchSize}):`, error);
            }
        }
        return results;
    }
}

// 创建全局AI服务实例
const aiService = new AIService();

// 导出AI服务
window.aiService = aiService;
