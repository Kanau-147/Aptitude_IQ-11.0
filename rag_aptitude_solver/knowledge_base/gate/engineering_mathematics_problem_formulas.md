# GATE Engineering Mathematics Problem Formulas

## Key Formulas

- **Linear systems** — Ax=b is consistent iff rank(A)=rank([A,b]). If consistent and rank(A) equals the number of unknowns, the solution is unique.
- **Maxima with a constraint** — For smooth f and g and a regular constraint, solve ∇f=λ∇g and g=c, then compare feasible candidates.
- **Separable PDE modes** — For uₜ=κuₓₓ on [0,L] with zero endpoint values, sine mode n decays as exp(−κ(nπ/L)²t).
- **Conditional mean and variance** — Use E[X]=Σ xP(X=x) or ∫xf(x)dx, and Var=E[X²]−E[X]². Conditional distributions use normalization by the conditioning probability.
- **Matrix norm reminder** — Frobenius norm ‖A‖F=√Σᵢⱼ|aᵢⱼ|²; spectral norm equals the largest singular value.
- **Numerical integration** — For a single Simpson panel on [a,b] with midpoint m, estimate (b−a)[f(a)+4f(m)+f(b)]/6.

## Worked Examples

### Linear systems

If A is 3×4 of rank 3 and augmented rank 3, there is one free variable.

### Maxima with a constraint

On x²+y²=1, the maximum of x is 1 at (1,0).

### Separable PDE modes

On [0,π] mode sin(2x) decays as e⁻⁴κᵗ.

### Conditional mean and variance

A fair die has E[X]=3.5 and Var=35/12.

### Matrix norm reminder

For diag(3,4), Frobenius norm is 5 and spectral norm is 4.

### Numerical integration

For f(x)=x³ on [0,2], Simpson yields 4 exactly.
