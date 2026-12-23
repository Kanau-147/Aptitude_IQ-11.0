# ODE PDE and Transform Methods

## Key Formulas

- **First-order linear ODE** — For y′+P(x)y=Q(x), use integrating factor μ=e^(∫P dx); then (μy)′=μQ.
- **Constant-coefficient ODE** — For ay″+by′+cy=0, solve ar²+br+c=0. Distinct real roots give C₁eʳ¹ˣ+C₂eʳ²ˣ.
- **Laplace derivative** — L{f′}=sF(s)−f(0); L{eᵃᵗ}=1/(s−a) for Re(s)>a.
- **Heat and wave equations** — One-dimensional heat: uₜ=κuₓₓ. Wave: uₜₜ=c²uₓₓ.
- **Fourier coefficients** — For a 2π-periodic f, aₙ=(1/π)∫₋π^π f(x)cos(nx)dx and bₙ=(1/π)∫₋π^π f(x)sin(nx)dx.

## Worked Examples

### First-order linear ODE

y′+2y=0 gives y=Ce⁻²ˣ.

### Constant-coefficient ODE

y″−3y′+2y=0 gives C₁eˣ+C₂e²ˣ.

### Laplace derivative

The transform of f′ for f=e²ᵗ is s/(s−2)−1=2/(s−2).

### Heat and wave equations

e⁻κᵏ²ᵗ sin(kx) solves the heat equation for a constant κ.

### Fourier coefficients

For sin x, b₁=1 and all other nonconstant coefficients vanish.

## Review Checklist

- Identify what is given and what is required.
- State the conditions on the formula and keep units consistent.
- Check the result by substituting back or estimating its size.
