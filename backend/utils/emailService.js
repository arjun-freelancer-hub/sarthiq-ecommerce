const ejs = require("ejs");
const path = require("path");
const transporter = require("./mailer");

const sendEmail = async (to, subject, templateName, templateData) => {
    try {
        const templatePath = path.join(__dirname, "../templates/emails", `${templateName}`);
        const emailBody = await ejs.renderFile(templatePath, templateData);

        const layoutPath = path.join(__dirname, "../templates/emails/layouts/base.ejs");
        const htmlContent = await ejs.renderFile(layoutPath, { body: emailBody , title: subject });
        
        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to,
            subject,
            html: htmlContent
        });
    }
    catch (error) {
        console.error("Error sending email:", error);
    }
}

module.exports = sendEmail;