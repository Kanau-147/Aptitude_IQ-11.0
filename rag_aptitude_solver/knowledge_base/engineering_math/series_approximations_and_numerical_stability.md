# Series Approximations and Numerical Stability

## Key Formulas

- **Taylor polynomial** — Tₙ(x)=Σ from k=0 to n of f⁽ᵏ⁾(a)(x−a)ᵏ/k!.
- **Remainder bound** — If |f⁽ⁿ⁺¹⁾|≤M on the interval joining a and x, |Rₙ|≤M|x−a|ⁿ⁺¹/(n+1)!.
- **Ratio test** — If lim |aₙ₊₁/aₙ|=L, L<1 gives absolute convergence, L>1 divergence, and L=1 is inconclusive.
- **Relative error** — Relative error = |approx−true|/|true| for nonzero true value.
- **Lagrange interpolation** — p(x)=Σᵢ yᵢ ∏ⱼ≠ᵢ (x−xⱼ)/(xᵢ−xⱼ), for distinct nodes.
- **Forward Euler stability** — For y′=λy and step h, the amplification factor is 1+hλ. Asymptotic stability requires |1+hλ|<1.

## Worked Examples

### Taylor polynomial

At a=0, cos x≈1−x²/2 for small x.

### Remainder bound

The linear approximation of sin(0.1) at 0 has error at most 0.005 using M=1.

### Ratio test

For aₙ=1/n!, L=0 and the series converges absolutely.

### Relative error

Approximating 50 by 49.8 gives 0.004 or 0.4%.

### Lagrange interpolation

Through (0,1) and (2,5), the interpolating line is 1+2x.

### Forward Euler stability

For λ=−4, h=0.3 gives factor −0.2, which is stable.
