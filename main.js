const generateBtn = document.getElementById('generate');
const numbersContainer = document.getElementById('numbers');

generateBtn.addEventListener('click', () => {
    numbersContainer.innerHTML = '';
    const numbers = new Set();
    while (numbers.size < 6) {
        const randomNumber = Math.floor(Math.random() * 45) + 1;
        numbers.add(randomNumber);
    }

    const sortedNumbers = Array.from(numbers).sort((a, b) => a - b);

    sortedNumbers.forEach(number => {
        const numberDiv = document.createElement('div');
        numberDiv.classList.add('number');
        numberDiv.textContent = number;
        
        let colorClass;
        if (number <= 10) {
            colorClass = 'color-1';
        } else if (number <= 20) {
            colorClass = 'color-2';
        } else if (number <= 30) {
            colorClass = 'color-3';
        } else if (number <= 40) {
            colorClass = 'color-4';
        } else {
            colorClass = 'color-5';
        }
        numberDiv.classList.add(colorClass);

        numbersContainer.appendChild(numberDiv);
    });
});