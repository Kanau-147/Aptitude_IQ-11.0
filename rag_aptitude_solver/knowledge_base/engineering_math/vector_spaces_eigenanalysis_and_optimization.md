# Vector Spaces Eigenanalysis and Optimization

## Key Formulas

- **Rank and nullity** — rank(A)+nullity(A)=number of columns.
- **Eigenvalues** — Solve det(A−λI)=0 and (A−λI)v=0 with v≠0. Trace and determinant equal the sum and product of eigenvalues with multiplicity.
- **Orthogonality** — projᵤv=(v·u)/(u·u) × u for u≠0.
- **Least squares** — AᵀAx=Aᵀb; if A has full column rank, x=(AᵀA)⁻¹Aᵀb.
- **Constrained extrema** — For regular constraint g=c, candidate points satisfy ∇f=λ∇g.

## Worked Examples

### Rank and nullity

A 3×5 matrix of rank 3 has nullity 2.

### Eigenvalues

diag(2,5) has eigenvalues 2,5, trace 7, determinant 10.

### Orthogonality

Projection of (3,4) onto (2,0) is (3,0).

### Least squares

Fitting a constant to 2,4,9 minimizes squares at their mean 5.

### Constrained extrema

Maximize x+y on x²+y²=2. The maximum is 2 at (1,1).

## Review Checklist

- Identify what is given and what is required.
- State the conditions on the formula and keep units consistent.
- Check the result by substituting back or estimating its size.
