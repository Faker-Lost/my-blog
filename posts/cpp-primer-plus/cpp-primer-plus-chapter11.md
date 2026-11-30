---
title: C++ Primer Plus 学习笔记 - 第11章 使用类
date: 2026-05-07
excerpt: 系统掌握运算符重载、友元函数、类型转换、对象转换与自定义数值类设计，理解“让类像内置类型一样工作”的核心机制。
tags:
  - C++
  - C++ Primer Plus
  - 学习笔记
  - 教程
series: C++ Primer Plus
seriesOrder: 12
---

## 本章概览

**Why This Matters**: 第10章解决了“如何定义类”的问题，第11章开始解决“如何让类具备自然的使用体验”。如果一个类不能像内置类型那样支持 `+`、`<<`、比较、类型转换，它在工程中的可用性和表达力都会明显下降。

**前置知识**: 建议先掌握第10章（对象和类）的构造函数、`const` 成员函数、类作用域和封装思想，否则在运算符重载与友元函数上容易把“语法糖”和“对象语义”混为一谈。

**核心目标**：

- 理解为什么要为类重载运算符
- 掌握成员运算符重载与友元运算符重载的分工
- 理解 `<<`、`>>`、`+`、`[]`、`()` 等典型重载模式
- 掌握转换构造函数和转换函数的行为边界
- 能实现一个具备自然接口的值类型类

```text
# 文件路径：notes/chapter11-knowledge-map.txt
第11章知识体系：使用类
├── 运算符重载
│   ├── 成员函数重载
│   ├── 非成员/友元重载
│   ├── 输入输出运算符
│   └── 算术与比较运算符
│
├── 类协作机制
│   ├── friend 友元函数
│   ├── friend 类/友元成员函数
│   └── 访问控制与封装边界
│
├── 类型转换
│   ├── 单参数构造函数
│   ├── conversion operator
│   └── explicit 抑制隐式转换
│
└── 工程实践
    ├── KISS：只重载符合直觉的运算符
    ├── YAGNI：不为了“炫技”而过度重载
    ├── SOLID：值类型职责单一
    └── DRY：复用复合赋值实现算术运算
```

---

## 一、基础知识讲解 (Core Concepts)

### 1.1 为什么类要支持运算符重载

运算符重载的目标不是“魔法”，而是让自定义类型拥有和内置类型一致的使用体验。

比如 `Complex`、`String`、`Vector2D` 这类值类型，如果不能支持 `a + b`、`cout << obj`，调用代码会很笨重：

```cpp
// 不自然的写法
Complex c3 = c1.add(c2);
printComplex(c3);

// 更自然的写法
Complex c3 = c1 + c2;
std::cout << c3 << '\n';
```

**KISS**：只重载那些“业务语义明确、用户预期稳定”的运算符。  
例如对二维坐标重载 `+` 很自然，但对 `User` 重载 `*` 通常没有意义。

---

### 1.2 成员运算符重载 vs 非成员运算符重载

大多数运算符都可以通过函数来实现，本质上只是不同的调用形式。

| 写法 | 形式 | 适合场景 |
|------|------|----------|
| 成员函数 | `a.operator+(b)` | 左操作数必须是当前类对象 |
| 非成员函数 | `operator+(a, b)` | 需要左右操作数对称 |
| 友元函数 | 有权访问私有成员的非成员函数 | `<<`、`>>`、对称算术运算 |

```cpp
// 文件路径：examples/ch11/vector2d.h
#ifndef VECTOR2D_H
#define VECTOR2D_H

class Vector2D {
public:
    Vector2D(double x = 0.0, double y = 0.0) : x_(x), y_(y) {}

    Vector2D operator+(const Vector2D& other) const {
        return Vector2D(x_ + other.x_, y_ + other.y_);
    }

    Vector2D& operator+=(const Vector2D& other) {
        x_ += other.x_;
        y_ += other.y_;
        return *this;
    }

private:
    double x_;
    double y_;
};

#endif
```

`operator+=` 很适合写成成员函数，因为它本来就要修改左值对象。  
而 `operator+` 可以基于 `operator+=` 复用逻辑，减少重复。

---

### 1.3 友元函数：给“外部函数”受控访问权限

`friend` 不是破坏封装，而是显式声明“这个外部函数是受信任协作者”。

最典型的例子就是流插入运算符 `<<`。左操作数是 `std::ostream`，不可能写成你的类成员函数，因此通常用友元。

```cpp
// 完整示例 - 可直接编译运行
// 文件名：stonewt_like.cpp
#include <iostream>

class Distance {
public:
    Distance(double meter = 0.0) : meter_(meter) {}

    Distance operator+(const Distance& other) const {
        return Distance(meter_ + other.meter_);
    }

    friend std::ostream& operator<<(std::ostream& os, const Distance& d);

private:
    double meter_;
};

std::ostream& operator<<(std::ostream& os, const Distance& d) {
    os << d.meter_ << " m";
    return os;
}

int main() {
    Distance d1(3.5);
    Distance d2(1.2);
    std::cout << (d1 + d2) << '\n';
    return 0;
}
```

**SOLID - 单一职责**：类负责维护自身状态，`operator<<` 负责输出表示。  
**封装边界**：友元应少而精，不要把一堆工具函数都声明成 `friend`。

---

### 1.4 输入输出运算符重载

对于自定义类型，`<<` 和 `>>` 是最常见、也最有价值的一组重载。

规则通常很固定：

- `operator<<` 返回 `std::ostream&`
- `operator>>` 返回 `std::istream&`
- 返回流对象本身，支持链式写法
- 一般写成非成员，必要时声明成友元

```cpp
// 完整示例 - 可直接编译运行
// 文件名：point_io.cpp
#include <iostream>

class Point {
public:
    Point(int x = 0, int y = 0) : x_(x), y_(y) {}

    friend std::ostream& operator<<(std::ostream& os, const Point& p);
    friend std::istream& operator>>(std::istream& is, Point& p);

private:
    int x_;
    int y_;
};

std::ostream& operator<<(std::ostream& os, const Point& p) {
    os << "(" << p.x_ << ", " << p.y_ << ")";
    return os;
}

std::istream& operator>>(std::istream& is, Point& p) {
    is >> p.x_ >> p.y_;
    return is;
}

int main() {
    Point p;
    std::cin >> p;
    std::cout << p << '\n';
    return 0;
}
```

---

### 1.5 重载算术运算符的推荐模式

工程里常用的简单模式是：

1. 先实现复合赋值运算符，如 `+=`
2. 再基于它实现 `+`

这样更符合 **DRY**，也能减少维护面。

```cpp
// 文件路径：examples/ch11/score.h
#ifndef SCORE_H
#define SCORE_H

class Score {
public:
    explicit Score(int value = 0) : value_(value) {}

    Score& operator+=(const Score& other) {
        value_ += other.value_;
        return *this;
    }

    friend Score operator+(Score left, const Score& right) {
        left += right;
        return left;
    }

    int value() const {
        return value_;
    }

private:
    int value_;
};

#endif
```

这种“按值接收左操作数，再复用 `+=`”的实现方式很常见，逻辑集中，代码最短。

---

### 1.6 下标运算符 `[]`

如果类内部像容器一样保存一组元素，就经常需要重载 `[]`。

通常要同时提供两版：

- 非 `const` 版本：可写
- `const` 版本：只读

```cpp
// 完整示例 - 可直接编译运行
// 文件名：safe_buffer.cpp
#include <cstddef>
#include <iostream>

class SafeBuffer {
public:
    static const std::size_t kSize = 5;

    SafeBuffer() : data_{0, 0, 0, 0, 0} {}

    int& operator[](std::size_t index) {
        return data_[index];
    }

    const int& operator[](std::size_t index) const {
        return data_[index];
    }

private:
    int data_[kSize];
};

int main() {
    SafeBuffer buf;
    buf[0] = 42;

    const SafeBuffer& ref = buf;
    std::cout << ref[0] << '\n';
    return 0;
}
```

**注意**：教材阶段常先演示基础写法，但工程代码通常还会增加边界检查或改用 `at()` 提供安全访问。

---

### 1.7 类型转换：单参数构造函数与转换函数

类和内置类型之间可以发生转换，来源主要有两种：

| 机制 | 形式 | 方向 |
|------|------|------|
| 转换构造函数 | `ClassName(int value)` | 其他类型 -> 当前类 |
| 转换函数 | `operator double() const` | 当前类 -> 其他类型 |

```cpp
// 完整示例 - 可直接编译运行
// 文件名：percent_convert.cpp
#include <iostream>

class Percent {
public:
    explicit Percent(double value = 0.0) : value_(value) {}

    double value() const {
        return value_;
    }

    explicit operator double() const {
        return value_;
    }

private:
    double value_;
};

int main() {
    Percent p(86.5);
    double raw = static_cast<double>(p);
    std::cout << raw << '\n';
    return 0;
}
```

**YAGNI**：只有当“转换”是业务中高频、自然、低歧义的行为时，才提供它。  
否则宁可要求调用方显式调用 `value()`。

---

## 二、进阶应用 (Modern C++ Practice)

### 2.1 `explicit` 是类型安全的第一道门

单参数构造函数默认可能触发隐式转换，这很容易制造“看起来能编译，实际语义含糊”的代码。

```cpp
// 文件路径：examples/ch11/explicit_price.cpp
#include <iostream>

class Price {
public:
    explicit Price(double amount) : amount_(amount) {}

    double amount() const {
        return amount_;
    }

private:
    double amount_;
};

int main() {
    Price p(19.9);      // OK
    // Price q = 19.9;  // 禁止隐式转换
    std::cout << p.amount() << '\n';
    return 0;
}
```

现代 C++ 中，除非你明确需要“像内置类型那样自动转换”，否则单参数构造函数优先加 `explicit`。

---

### 2.2 让非成员运算符保持对称性

如果你希望 `a + b` 和 `b + a` 都自然成立，尤其当左操作数不一定是当前类时，优先考虑非成员运算符。

```cpp
// 文件路径：examples/ch11/weight.h
#ifndef WEIGHT_H
#define WEIGHT_H

class Weight {
public:
    explicit Weight(double kg = 0.0) : kg_(kg) {}

    double kg() const { return kg_; }

private:
    double kg_;

    friend Weight operator+(const Weight& left, const Weight& right);
};

inline Weight operator+(const Weight& left, const Weight& right) {
    return Weight(left.kg_ + right.kg_);
}

#endif
```

这类设计更接近数学对象，也更符合接口直觉。

---

### 2.3 前置 `++` 和后置 `++` 的签名区别

这类运算符是经典面试点。

| 运算符 | 签名 | 返回值语义 |
|--------|------|------------|
| 前置 `++x` | `T& operator++()` | 返回递增后的自身引用 |
| 后置 `x++` | `T operator++(int)` | 返回递增前的旧值副本 |

```cpp
// 文件路径：examples/ch11/counter_inc.cpp
#include <iostream>

class Counter {
public:
    explicit Counter(int value = 0) : value_(value) {}

    Counter& operator++() {
        ++value_;
        return *this;
    }

    Counter operator++(int) {
        Counter old(*this);
        ++value_;
        return old;
    }

    int value() const {
        return value_;
    }

private:
    int value_;
};

int main() {
    Counter c(3);
    std::cout << (++c).value() << '\n';
    std::cout << (c++).value() << '\n';
    std::cout << c.value() << '\n';
    return 0;
}
```

---

### 2.4 优先把类设计成“值类型”

第11章很多示例（如 `Time`、`Complex`、`Stonewt`）本质上都在训练一种能力：把类设计成稳定、可复制、可打印、可比较的值类型。

值类型通常具备这些特点：

- 拷贝后两个对象互不影响
- 运算结果返回新对象，而不是神秘地修改旧对象
- 输出格式清晰稳定
- 没有隐藏的外部资源依赖

这符合 **KISS** 和 **SOLID**：一个值对象只表达数据语义，不承载复杂副作用。

---

## 三、工程陷阱与避坑指南 (Engineering Pitfalls)

### 3.1 为了炫技而过度重载

**现象**：代码“能编译”，但接口非常反直觉。  
**原因**：把运算符重载当成语法展示，而不是语义设计。  
**解决方案**：只重载那些用户一眼就能理解的运算符。

例如：

- `Vector + Vector`：自然
- `Money << 3` 表示打折：不自然
- `User * User`：高歧义

---

### 3.2 `operator<<` 忘记返回流引用

**现象**：链式输出失败，例如 `cout << a << b;` 报错。  
**原因**：重载函数没有返回 `std::ostream&`。  
**解决方案**：始终返回传入的流对象本身。

---

### 3.3 隐式转换引发二义性

**现象**：编译器报重载歧义，或意外调用了不想要的构造函数。  
**原因**：单参数构造函数或转换函数过于宽松。  
**解决方案**：优先使用 `explicit`，并减少不必要的双向转换。

```cpp
// 完整示例 - 可直接编译运行
// 文件名：pitfall_implicit.cpp
#include <iostream>

class Meter {
public:
    explicit Meter(double value) : value_(value) {}

private:
    double value_;
};

void print(Meter) {
    std::cout << "Meter\n";
}

int main() {
    // print(1.5);  // 若没有 explicit，这里会发生隐式转换
    print(Meter(1.5));
    return 0;
}
```

---

### 3.4 把修改型运算符实现成返回值对象

**现象**：`a += b += c` 等链式调用行为异常或性能变差。  
**原因**：`operator+=`、`operator=` 没有返回 `*this` 引用。  
**解决方案**：修改当前对象的运算符通常返回 `ClassName&`。

---

### 3.5 `[]` 只提供一种版本

**现象**：`const` 对象无法读取，或者非常量对象无法写入。  
**原因**：没有同时提供 `const`/非 `const` 重载。  
**解决方案**：容器类接口成对设计，保持只读/可写语义清晰。

---

### 3.6 友元滥用导致封装形同虚设

**现象**：类的大量私有成员被外部函数随意操作。  
**原因**：把 `friend` 当成“图省事”的快捷入口。  
**解决方案**：优先公开最小必要接口，只把确实需要的协作者声明为友元。

---

## 四、面试高频考点 (Interview Focus)

### Q1: 为什么 `operator<<` 通常写成友元而不是成员函数？

**答**：因为左操作数是 `std::ostream`，不是你的类对象。成员函数要求左操作数必须是当前类实例，所以通常写成非成员函数，必要时用友元访问私有成员。

---

### Q2: 哪些运算符更适合重载为成员函数？

**答**：凡是必须修改左操作数自身状态的运算符，通常适合写成成员函数，例如 `=`、`+=`、`-=`、`[]`、`()`、`->`。

---

### Q3: 前置 `++` 和后置 `++` 的区别是什么？

**答**：
1. 前置签名是 `T& operator++()`，返回递增后的对象引用
2. 后置签名是 `T operator++(int)`，形参中的 `int` 只是占位区分
3. 后置通常要保存旧值副本，因此成本更高

---

### Q4: 什么情况下单参数构造函数应该加 `explicit`？

**答**：现代 C++ 里默认都该优先加，除非你非常明确地希望该类型支持自然的隐式转换，否则它会带来二义性和误用风险。

---

### Q5: 友元函数会破坏封装吗？

**答**：不会自动破坏。友元是显式授权的例外机制，关键问题不在“能不能用”，而在“是否克制使用”。少量、边界清晰的友元是合理设计。

---

### Q6: `operator+` 和 `operator+=` 应该怎么分工？

**答**：`operator+=` 修改当前对象，通常返回引用；`operator+` 返回一个新对象，常基于 `operator+=` 复用实现，这是更稳妥的工程写法。

---

### Q7: 类型转换函数 `operator Type()` 有什么风险？

**答**：它可能让对象在不经意间被转换成基础类型，造成重载歧义和可读性下降。现代代码通常会把它标记为 `explicit`，或者干脆不提供。

---

## 五、总结与回顾 (Summary & Review)

### 核心记忆点

| 主题 | 关键点 |
|------|--------|
| 运算符重载 | 目标是让类像内置类型一样自然使用，而不是追求语法炫技 |
| 成员 vs 非成员 | 修改左值状态的适合成员；需要对称性的适合非成员/友元 |
| 输入输出重载 | `<<`/`>>` 通常返回流引用，支持链式调用 |
| 友元函数 | 是受控协作机制，不应被滥用 |
| `operator+=` | 常作为 `operator+` 的实现基础，符合 DRY |
| `[]` 重载 | 通常要同时提供 const 和非 const 版本 |
| 类型转换 | 单参数构造和转换函数都要谨慎，现代代码优先 `explicit` |
| 值类型设计 | 拷贝稳定、语义清晰、行为自然，是类设计的重要目标 |

### 类接口设计自检清单

- [ ] 当前重载的运算符是否符合用户直觉？
- [ ] 修改型运算符是否返回 `*this` 引用？
- [ ] 是否把可疑的隐式转换限制为 `explicit`？
- [ ] 是否只在确有必要时使用 `friend`？
- [ ] `const` 对象是否能正常调用只读接口？
- [ ] 是否避免为低语义价值的场景硬凑运算符重载？

---

## 参考资料（在线）

- [cppreference - Operators](https://en.cppreference.com/w/cpp/language/operators)
- [cppreference - Operator overloading](https://en.cppreference.com/w/cpp/language/operators#Operator_overloading)
- [cppreference - Friend declaration](https://en.cppreference.com/w/cpp/language/friend)
- [cppreference - User-defined conversion function](https://en.cppreference.com/w/cpp/language/cast_operator)
- [cppreference - explicit specifier](https://en.cppreference.com/w/cpp/language/explicit)
- [cppreference - Copy assignment operator](https://en.cppreference.com/w/cpp/language/as_operator)
- [C++ Core Guidelines - C.160: Define operators primarily to mimic conventional usage](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#c160-define-operators-primarily-to-mimic-conventional-usage)

---

> **下一章预告**：第12章《类和动态内存分配》将进入拷贝控制、析构语义和资源管理，这是从“会写类”走向“写对类”的关键分水岭。
