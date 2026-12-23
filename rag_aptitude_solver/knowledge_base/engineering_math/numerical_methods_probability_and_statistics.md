# Numerical Methods Probability and Statistics

## Key Formulas

- **Root finding** — Bisection halves a sign-changing bracket for continuous f; Newton: xₙ₊₁=xₙ−f(xₙ)/f′(xₙ) when f′≠0.
- **Numerical quadrature** — Composite trapezoid: h[(f₀+fₙ)/2+Σ interior fᵢ]. Composite Simpson uses weights 1,4,2,…,4,1 times h/3 for even n.
- **Euler method** — For y′=f(t,y), yₙ₊₁=yₙ+h f(tₙ,yₙ).
- **Distributions** — Binomial: P(X=k)=nCk pᵏ(1−p)ⁿ⁻ᵏ; Poisson: P(X=k)=e⁻λ λᵏ/k!; standard normal z=(x−μ)/σ.
- **Sample variance** — s²=Σ(xᵢ−x̄)²/(n−1), n>1. Standard error of the mean is s/√n under independent sampling.

## Worked Examples

### Root finding

For x²−2, Newton from 1 gives x₁=1.5 and x₂≈1.4167.

### Numerical quadrature

Simpson on x² over [0,2] with h=1 gives (0+4+4)/3=8/3.

### Euler method

Starting y(0)=1 with y′=y and h=0.1 gives y₁=1.1.

### Distributions

For three fair flips, P(exactly 2 heads)=3/8.

### Sample variance

For sample 2,4,6, the mean is 4, variance is 4, and standard error is 2/√3.

## Review Checklist

- Identify what is given and what is required.
- State the conditions on the formula and keep units consistent.
- Check the result by substituting back or estimating its size.
