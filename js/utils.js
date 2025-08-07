// 工具函数模块

// 提取选项字母的辅助函数
function extractOptionLetter(answer) {
    if (!answer) return '';
    
    // 如果答案只是一个字母，直接返回
    if (answer.length === 1 && /^[A-Z]$/i.test(answer)) {
        return answer.toUpperCase();
    }
    
    // 如果答案是 "A"、"B"、"C"、"D" 格式，直接返回
    if (/^[A-Z]$/i.test(answer.trim())) {
        return answer.trim().toUpperCase();
    }
    
    // 如果答案是 "A. 选项内容" 格式，提取字母
    const match = answer.match(/^([A-Z])\./i);
    if (match) {
        return match[1].toUpperCase();
    }
    
    // 如果答案是 "选项内容" 格式，查找开头的字母
    const letterMatch = answer.match(/^([A-Z])/i);
    if (letterMatch) {
        return letterMatch[1].toUpperCase();
    }
    
    // 如果都不匹配，返回原答案用于直接比较
    return answer;
}

// 数字动画函数
function animateNumber(element, start, end, duration) {
    if (typeof end === 'string' && end.includes('%')) {
        const numEnd = parseInt(end);
        let current = start;
        const increment = (numEnd - start) / (duration / 16);
        
        const timer = setInterval(() => {
            current += increment;
            if (current >= numEnd) {
                current = numEnd;
                clearInterval(timer);
            }
            element.textContent = Math.floor(current) + '%';
        }, 16);
    } else {
        let current = start;
        const increment = (end - start) / (duration / 16);
        
        const timer = setInterval(() => {
            current += increment;
            if (current >= end) {
                current = end;
                clearInterval(timer);
            }
            element.textContent = Math.floor(current);
        }, 16);
    }
}

// 格式化时间
function formatTime(milliseconds) {
    const minutes = Math.floor(milliseconds / 60000);
    const seconds = Math.floor((milliseconds % 60000) / 1000);
    return minutes > 0 ? `${minutes}分${seconds}秒` : `${seconds}秒`;
}

// 格式化时间为 MM:SS 格式
function formatTimeMMSS(milliseconds) {
    const minutes = Math.floor(milliseconds / 60000);
    const seconds = Math.floor((milliseconds % 60000) / 1000);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

// 生成唯一ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// 深拷贝对象
function deepClone(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (obj instanceof Date) return new Date(obj.getTime());
    if (obj instanceof Array) return obj.map(item => deepClone(item));
    if (typeof obj === 'object') {
        const clonedObj = {};
        for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
                clonedObj[key] = deepClone(obj[key]);
            }
        }
        return clonedObj;
    }
}

// 防抖函数
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// 节流函数
function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// 随机打乱数组
function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// 获取难度标签的CSS类
function getDifficultyClass(difficulty) {
    switch (difficulty) {
        case 'easy': return 'difficulty-easy';
        case 'medium': return 'difficulty-medium';
        case 'hard': return 'difficulty-hard';
        default: return '';
    }
}

// 获取难度的中文名称
function getDifficultyName(difficulty) {
    switch (difficulty) {
        case 'easy': return '简单';
        case 'medium': return '中等';
        case 'hard': return '困难';
        default: return '未知';
    }
}

// 获取题目类型名称
function getQuestionTypeName(type) {
    switch (type) {
        case 'single': return '单选题';
        case 'multiple': return '多选题';
        case 'judge': return '判断题';
        case 'fill': return '填空题';
        default: return '未知类型';
    }
}

// 获取题目类型样式类
function getQuestionTypeClass(type) {
    switch (type) {
        case 'single': return 'type-single';
        case 'multiple': return 'type-multiple';
        case 'judge': return 'type-judge';
        case 'fill': return 'type-fill';
        default: return 'type-unknown';
    }
}

// 显示通知消息
function showNotification(message, type = 'info') {
    // 创建通知元素
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    // 添加样式
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 20px;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;
    
    // 根据类型设置背景色
    switch (type) {
        case 'success':
            notification.style.background = 'var(--success-color)';
            break;
        case 'error':
            notification.style.background = 'var(--error-color)';
            break;
        case 'warning':
            notification.style.background = 'var(--warning-color)';
            break;
        default:
            notification.style.background = 'var(--primary-color)';
    }
    
    document.body.appendChild(notification);
    
    // 3秒后自动移除
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// 添加通知动画样式
if (!document.querySelector('#notification-styles')) {
    const style = document.createElement('style');
    style.id = 'notification-styles';
    style.textContent = `
        @keyframes slideIn {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        
        @keyframes slideOut {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(style);
}

// 导出函数（如果使用模块系统）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        extractOptionLetter,
        animateNumber,
        formatTime,
        formatTimeMMSS,
        generateId,
        deepClone,
        debounce,
        throttle,
        shuffleArray,
        getDifficultyClass,
        getDifficultyName,
        getQuestionTypeName,
        getQuestionTypeClass,
        showNotification,
        normalizeJudgeAnswer,
        compareJudgeAnswers,
        compareFillAnswers,
        formatAnswerDisplay
    };
}

// 标准化判断题答案
function normalizeJudgeAnswer(answer) {
    if (typeof answer !== 'string') {
        return answer;
    }

    const lowerAnswer = answer.toLowerCase().trim();

    // 将各种格式的true/false转换为标准格式
    if (lowerAnswer === 'true' || lowerAnswer === 't' || lowerAnswer === '1' || lowerAnswer === 'yes' || lowerAnswer === '是' || lowerAnswer === '对') {
        return '正确';
    } else if (lowerAnswer === 'false' || lowerAnswer === 'f' || lowerAnswer === '0' || lowerAnswer === 'no' || lowerAnswer === '否' || lowerAnswer === '错') {
        return '错误';
    }

    // 如果已经是标准格式，直接返回
    if (lowerAnswer === '正确' || lowerAnswer === '错误') {
        return answer;
    }

    // 其他情况返回原值
    return answer;
}

// 比较判断题答案
function compareJudgeAnswers(userAnswer, correctAnswer) {
    const normalizedUser = normalizeJudgeAnswer(userAnswer);
    const normalizedCorrect = normalizeJudgeAnswer(correctAnswer);
    return normalizedUser === normalizedCorrect;
}

// 比较填空题答案
function compareFillAnswers(userAnswers, correctAnswers) {
    if (!Array.isArray(userAnswers) || !Array.isArray(correctAnswers)) {
        return false;
    }

    if (userAnswers.length !== correctAnswers.length) {
        return false;
    }

    // 标准化答案格式（去除空格，转小写）
    const normalizeAnswer = (answer) => {
        if (typeof answer !== 'string') return '';
        return answer.trim().toLowerCase();
    };

    // 逐个比较每个空格的答案
    for (let i = 0; i < userAnswers.length; i++) {
        const userAnswer = normalizeAnswer(userAnswers[i]);
        const correctAnswer = normalizeAnswer(correctAnswers[i]);

        // 支持多个可能的正确答案（用|分隔）
        if (correctAnswer.includes('|')) {
            const possibleAnswers = correctAnswer.split('|').map(ans => ans.trim());
            if (!possibleAnswers.includes(userAnswer)) {
                return false;
            }
        } else {
            if (userAnswer !== correctAnswer) {
                return false;
            }
        }
    }

    return true;
}

// 比较多选题答案
function compareMultipleAnswers(userAnswers, correctAnswers) {
    if (!Array.isArray(userAnswers) || !Array.isArray(correctAnswers)) {
        return false;
    }

    // 如果数量不同，直接返回false
    if (userAnswers.length !== correctAnswers.length) {
        return false;
    }

    // 标准化答案格式（去除空格，统一大小写）
    const normalizeAnswer = (answer) => {
        if (typeof answer !== 'string') return String(answer);
        return answer.trim();
    };

    const normalizedUser = userAnswers.map(normalizeAnswer).sort();
    const normalizedCorrect = correctAnswers.map(normalizeAnswer).sort();

    // 比较排序后的数组
    for (let i = 0; i < normalizedUser.length; i++) {
        if (normalizedUser[i] !== normalizedCorrect[i]) {
            return false;
        }
    }

    return true;
}

// 格式化答案显示
function formatAnswerDisplay(answer, questionType) {
    if (questionType === 'judge') {
        return normalizeJudgeAnswer(answer);
    }

    if (questionType === 'fill') {
        if (Array.isArray(answer)) {
            return answer.map((ans, index) => `第${index + 1}空: ${ans}`).join('; ');
        }
        return answer;
    }

    if (Array.isArray(answer)) {
        return answer.join(', ');
    }

    return answer;
}
