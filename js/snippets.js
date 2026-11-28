// --- SNIPPETS & INTELLISENSE ---
const SNIPPETS = [
  { gatilho: 'sis', label: 'Sistema / Por partes', preview: '{ ...', latex: '\\begin{cases} #? \\\\ #0 \\end{cases}' },
  { gatilho: 'mat', label: 'Matriz 2×2 (parênteses)', preview: '( a b )', latex: '\\begin{pmatrix} #? & #0 \\\\ #0 & #0 \\end{pmatrix}' },
  { gatilho: 'bmat', label: 'Matriz 2×2 (colchetes)', preview: '[ a b ]', latex: '\\begin{bmatrix} #? & #0 \\\\ #0 & #0 \\end{bmatrix}' },
  // Base num grupo invisível (\left. \right.): o cursor começa na base e o Enter vai para o expoente
  { gatilho: 'pot', label: 'Potência (base e expoente)', preview: 'xⁿ', latex: '\\left.#?\\right.^{#0}', palavras: 'exponenciacao expoente elevado potencia quadrado cubo' },
  { gatilho: 'rai', label: 'Raiz quadrada', preview: '√x', latex: '\\sqrt{#?}' },
  { gatilho: 'nrai', label: 'Raiz enésima', preview: 'ⁿ√x', latex: '\\sqrt[#?]{#0}' },
  { gatilho: 'lim', label: 'Limite', preview: 'lim x→∞', latex: '\\lim_{#? \\to #0}' },
  { gatilho: 'int', label: 'Integral definida', preview: '∫ₐᵇ', latex: '\\int_{#?}^{#0} #0 \\, dx' },
  { gatilho: 'sum', label: 'Somatório', preview: '∑', latex: '\\sum_{#?}^{#0}' },
  { gatilho: 'der', label: 'Derivada d/dx', preview: 'd/dx', latex: '\\frac{d#?}{dx}' },
  { gatilho: 'par', label: 'Derivada parcial', preview: '∂/∂x', latex: '\\frac{\\partial #?}{\\partial #0}' },
  { gatilho: 'vet', label: 'Vetor', preview: 'v⃗', latex: '\\vec{#?}' },
  { gatilho: 'norm', label: 'Norma ||x||', preview: '‖x‖', latex: '\\left\\Vert #? \\right\\Vert' },
  { gatilho: 'sen', label: 'Seno', preview: 'sen(x)', latex: '\\operatorname{sen}\\left(#?\\right)' }
];

// Símbolos e funções do catálogo (\). "palavras" ajuda a achar pelo nome em português.
const SIMBOLOS = [
  // Letras gregas
  { gatilho: 'alpha', label: 'Alfa', preview: 'α', latex: '\\alpha' },
  { gatilho: 'beta', label: 'Beta', preview: 'β', latex: '\\beta' },
  { gatilho: 'gamma', label: 'Gama', preview: 'γ', latex: '\\gamma' },
  { gatilho: 'delta', label: 'Delta', preview: 'δ', latex: '\\delta' },
  { gatilho: 'Delta', label: 'Delta maiúsculo', preview: 'Δ', latex: '\\Delta', palavras: 'variacao' },
  { gatilho: 'epsilon', label: 'Épsilon', preview: 'ε', latex: '\\varepsilon' },
  { gatilho: 'theta', label: 'Teta', preview: 'θ', latex: '\\theta', palavras: 'angulo' },
  { gatilho: 'lambda', label: 'Lambda', preview: 'λ', latex: '\\lambda', palavras: 'autovalor' },
  { gatilho: 'mu', label: 'Mi', preview: 'μ', latex: '\\mu', palavras: 'media' },
  { gatilho: 'pi', label: 'Pi', preview: 'π', latex: '\\pi' },
  { gatilho: 'rho', label: 'Rô', preview: 'ρ', latex: '\\rho' },
  { gatilho: 'sigma', label: 'Sigma', preview: 'σ', latex: '\\sigma', palavras: 'desvio padrao' },
  { gatilho: 'Sigma', label: 'Sigma maiúsculo', preview: 'Σ', latex: '\\Sigma' },
  { gatilho: 'phi', label: 'Fi', preview: 'φ', latex: '\\varphi' },
  { gatilho: 'omega', label: 'Ômega', preview: 'ω', latex: '\\omega' },
  { gatilho: 'Omega', label: 'Ômega maiúsculo', preview: 'Ω', latex: '\\Omega' },
  // Operadores
  { gatilho: 'frac', label: 'Fração', preview: 'a/b', latex: '\\frac{#?}{#0}', palavras: 'divisao' },
  { gatilho: 'infty', label: 'Infinito', preview: '∞', latex: '\\infty' },
  { gatilho: 'pm', label: 'Mais ou menos', preview: '±', latex: '\\pm' },
  { gatilho: 'cdot', label: 'Ponto (produto)', preview: '·', latex: '\\cdot', palavras: 'multiplicacao vezes escalar' },
  { gatilho: 'times', label: 'Vezes', preview: '×', latex: '\\times', palavras: 'multiplicacao produto vetorial' },
  { gatilho: 'div', label: 'Dividido', preview: '÷', latex: '\\div', palavras: 'divisao' },
  { gatilho: 'abs', label: 'Módulo |x|', preview: '|x|', latex: '\\left|#?\\right|', palavras: 'valor absoluto' },
  { gatilho: 'partial', label: 'Parcial', preview: '∂', latex: '\\partial', palavras: 'derivada' },
  { gatilho: 'nabla', label: 'Nabla (gradiente)', preview: '∇', latex: '\\nabla', palavras: 'gradiente' },
  { gatilho: 'prod', label: 'Produtório', preview: '∏', latex: '\\prod_{#?}^{#0}' },
  { gatilho: 'binom', label: 'Binomial', preview: '(n k)', latex: '\\binom{#?}{#0}', palavras: 'combinacao' },
  // Relações
  { gatilho: 'neq', label: 'Diferente', preview: '≠', latex: '\\neq' },
  { gatilho: 'le', label: 'Menor ou igual', preview: '≤', latex: '\\le' },
  { gatilho: 'ge', label: 'Maior ou igual', preview: '≥', latex: '\\ge' },
  { gatilho: 'approx', label: 'Aproximadamente', preview: '≈', latex: '\\approx' },
  { gatilho: 'equiv', label: 'Equivalente / côngruo', preview: '≡', latex: '\\equiv', palavras: 'congruente' },
  { gatilho: 'propto', label: 'Proporcional', preview: '∝', latex: '\\propto' },
  // Conjuntos e lógica
  { gatilho: 'in', label: 'Pertence', preview: '∈', latex: '\\in' },
  { gatilho: 'notin', label: 'Não pertence', preview: '∉', latex: '\\notin' },
  { gatilho: 'subset', label: 'Contido', preview: '⊂', latex: '\\subset', palavras: 'subconjunto' },
  { gatilho: 'subseteq', label: 'Contido ou igual', preview: '⊆', latex: '\\subseteq', palavras: 'subconjunto' },
  { gatilho: 'cup', label: 'União', preview: '∪', latex: '\\cup' },
  { gatilho: 'cap', label: 'Interseção', preview: '∩', latex: '\\cap' },
  { gatilho: 'emptyset', label: 'Conjunto vazio', preview: '∅', latex: '\\emptyset' },
  { gatilho: 'forall', label: 'Para todo', preview: '∀', latex: '\\forall', palavras: 'qualquer' },
  { gatilho: 'exists', label: 'Existe', preview: '∃', latex: '\\exists' },
  { gatilho: 'RR', label: 'Reais', preview: 'ℝ', latex: '\\mathbb{R}' },
  { gatilho: 'NN', label: 'Naturais', preview: 'ℕ', latex: '\\mathbb{N}' },
  { gatilho: 'ZZ', label: 'Inteiros', preview: 'ℤ', latex: '\\mathbb{Z}' },
  { gatilho: 'QQ', label: 'Racionais', preview: 'ℚ', latex: '\\mathbb{Q}' },
  { gatilho: 'CC', label: 'Complexos', preview: 'ℂ', latex: '\\mathbb{C}' },
  // Setas
  { gatilho: 'to', label: 'Tende a / seta', preview: '→', latex: '\\to', palavras: 'seta direita' },
  { gatilho: 'Rightarrow', label: 'Implica', preview: '⇒', latex: '\\Rightarrow', palavras: 'seta' },
  { gatilho: 'Leftrightarrow', label: 'Se e somente se', preview: '⇔', latex: '\\Leftrightarrow', palavras: 'equivale seta' },
  { gatilho: 'mapsto', label: 'Leva em', preview: '↦', latex: '\\mapsto', palavras: 'seta' },
  // Funções
  { gatilho: 'cos', label: 'Cosseno', preview: 'cos', latex: '\\cos\\left(#?\\right)' },
  { gatilho: 'tan', label: 'Tangente', preview: 'tan', latex: '\\tan\\left(#?\\right)' },
  { gatilho: 'ln', label: 'Logaritmo natural', preview: 'ln', latex: '\\ln\\left(#?\\right)' },
  { gatilho: 'log', label: 'Logaritmo', preview: 'log', latex: '\\log_{#?}\\left(#0\\right)' },
  { gatilho: 'exp', label: 'Exponencial', preview: 'eˣ', latex: 'e^{#?}' }
];
