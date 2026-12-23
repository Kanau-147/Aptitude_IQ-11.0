# GATE • Engineering mathematics

## Chapter 1 • Linear systems and rank

Use row elimination to expose pivots. A zero coefficient row with a nonzero right side makes a system inconsistent.

**Worked example** — Solve x + 2y = 5 and 2x + 5y = 12. Subtract twice row one from row two to get y = 2. Back substitution gives x = 1. Two pivots give uniqueness.

## Chapter 2 • Eigenvalues

An eigenvector keeps its direction up to scaling. Find values making A − λI singular, then solve for a nonzero vector.

**Worked example** — For rows (2, 1) and (1, 2), the determinant equation is (2 − λ)² − 1 = 0. Roots are 3 and 1. Multiplication verifies vectors (1, 1) and (1, −1) respectively.

## Chapter 3 • Differential calculus

Locate stationary points and check endpoints on a closed interval. The sign of the second derivative classifies ordinary stationary points.

**Worked example** — For f(x) = x² − 6x + 11 on [0, 5], f′ = 2x − 6 vanishes at 3. Values at 0, 3, 5 are 11, 2, 6. Minimum 2 and maximum 11.

## Chapter 4 • Integration by parts

Choose a factor that simplifies upon differentiation. Carry the boundary term through definite integration.

**Worked example** — Integrate x eˣ from 0 to 1. Set u = x and dv = eˣ dx. The boundary term is e, and the remaining integral is e − 1. The result is 1.

## Chapter 5 • First-order differential equations

Put the equation in linear form. Multiply by an integrating factor so the left side becomes a product derivative.

**Worked example** — Solve y′ + 2y = 4 with y(0) = 1. Multiply by e²ˣ and integrate to get e²ˣy = 2e²ˣ + C. The initial value gives C = −1, hence y = 2 − e⁻²ˣ.

## Chapter 6 • Vector calculus

The gradient points toward steepest increase. Normalise the direction vector before projecting the gradient onto it.

**Worked example** — For f = x²y at (2, 1), the gradient (2xy, x²) becomes (4, 4). Along (3, 4) use (3/5, 4/5). The dot product gives 28/5.

## Chapter 7 • Conditional probability

Partition by the source of an observation. Weight each conditional rate by its source probability before reversing the condition.

**Worked example** — A produces 60% of units with 2% defective. B produces 40% with 5% defective. Defect probability = 0.012 + 0.020 = 0.032. Given a defect, B has probability 0.020/0.032 = 0.625.

## Chapter 8 • Complex variables

Write a complex function as u + iv. For continuously differentiable components, test the Cauchy–Riemann equations on an open region.

**Worked example** — For z², u = x² − y² and v = 2xy. Then uₓ = vᵧ = 2x and uᵧ = −vₓ = −2y. Both hold everywhere, so z² is analytic.

## Chapter 9 • Numerical methods

Newton’s method uses the tangent intercept as the next estimate. Avoid steps where the derivative vanishes and check the residual.

**Worked example** — Approximate √2 with f(x) = x² − 2. Start at 1.5. Subtract 0.25/3 to get 1.41667. A second iteration gives about 1.41422.

## Key Formulas

- **Linear systems and rank** — A consistent system has rank(A) = rank([A b]). Uniqueness requires rank equal to the number of unknowns.
- **Eigenvalues** — det(A − λI) = 0. Eigenvalue sum = trace and product = determinant, counting multiplicities.
- **Differential calculus** — At f′ = 0, positive f″ implies a local minimum and negative f″ a local maximum.
- **Integration by parts** — ∫u dv = uv − ∫v du.
- **First-order differential equations** — For y′ + P(x)y = Q(x), μ = exp(∫P dx) and y = (∫μQ dx + C)/μ.
- **Vector calculus** — Directional derivative = ∇f · u for unit vector u.
- **Conditional probability** — P(B given D) = P(D given B)P(B)/P(D) when P(D) > 0.
- **Complex variables** — Cauchy–Riemann equations are uₓ = vᵧ and uᵧ = −vₓ.
- **Numerical methods** — Next estimate = x − f(x)/f′(x).
