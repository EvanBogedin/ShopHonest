// Change padding of menu button to
// dynamically center the title
const icons = document.getElementById("icons");
const button = document.getElementById("menuToggle");

var iconsWidth = Math.round(icons.getBoundingClientRect().width);
var buttonWidth = Math.round(button.getBoundingClientRect().width);

var marginRight = iconsWidth - buttonWidth;

button.style.marginRight = `${marginRight}px`;


// Show and hide the navigation menu
document.getElementById("menuToggle").addEventListener("click", function () {
  const menu = document.getElementById("menuContent");
  const button = document.getElementById("menuToggle");

  // Get button position
  const rect = button.getBoundingClientRect();

  // Set dropdown position dynamically
  menu.style.top = `${rect.bottom + 15}px`; // 15px below the button
  menu.style.left = `${rect.left}px`; // Align with button

  // Toggle visibility
  menu.style.display = menu.style.display === "block" ? "none" : "block";
});
