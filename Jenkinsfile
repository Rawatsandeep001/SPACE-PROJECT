
pipeline {
    agent any

    stages {

        stage('Git Checkout') {
            steps {
                git branch: 'main',
                    url: 'https://github.com/Rawatsandeep001/SPACE-PROJECT.git'
            }
        }

        stage('SonarQube Analysis') {
            steps {
                script {
                    def scannerHome = tool 'sonar-scanner'

                    withSonarQubeEnv('SonarQube') {
                        sh """
                            "\${scannerHome}/bin/sonar-scanner" \
                            -Dsonar.projectKey=sonar-project \
                            -Dsonar.projectName=sonar-project \
                            -Dsonar.sources=space-science/upload
                        """
                    }
                }
            }
        }
    }
}
